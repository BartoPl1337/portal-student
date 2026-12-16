import type { FunctionReturnType } from "convex/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { createTestConvex, createTestUser } from "./test.setup";

describe("P1-15: paginacja, indeksy i przetwarzanie partiami bez ucinania danych", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("paginuje listę kontaktów powyżej 60 profili", async () => {
    const t = createTestConvex();
    const me = await createTestUser(t, { name: "Użytkownik 0", role: "student" });

    // 70 dodatkowych profili (ponad stary limit 60)
    await t.run(async (ctx) => {
      for (let i = 1; i <= 70; i += 1) {
        await ctx.db.insert("userProfiles", {
          userId: `contact-user-${i}`,
          role: "student",
          faculty: "WMI",
        });
      }
    });

    const seen = new Set<string>();
    let cursor: string | null = null;
    let isDone = false;
    while (!isDone) {
      const page: FunctionReturnType<typeof api.messages.listContacts> =
        await me.asUser.query(api.messages.listContacts, {
          paginationOpts: { numItems: 25, cursor },
        });
      for (const item of page.page) seen.add(item.userId);
      isDone = page.isDone;
      cursor = page.continueCursor;
    }

    expect(seen.size).toBe(70);
    expect(seen.has("contact-user-70")).toBe(true);
  });

  it("paginuje rozmowy powyżej 100 i deduplikuje rozmowę 1:1 przez indeks directKey", async () => {
    const t = createTestConvex();
    const alice = await createTestUser(t, { name: "Alicja", role: "student" });
    const partner110 = await createTestUser(t, {
      name: "Partner 110",
      role: "student",
    });

    // 109 istniejących rozmów z innymi osobami + 1 rozmowa z partner110 (razem 110)
    await t.run(async (ctx) => {
      const now = Date.now();
      for (let i = 1; i <= 109; i += 1) {
        const otherId = `conv-other-${i}`;
        const convId = await ctx.db.insert("conversations", {
          directKey: [alice.userId, otherId].sort().join(":"),
          lastMessageAt: now + i,
          lastMessagePreview: `Wiadomość ${i}`,
        });
        await ctx.db.insert("conversationMembers", {
          conversationId: convId,
          userId: alice.userId,
          lastReadAt: 0,
          lastMessageAt: now + i,
        });
        await ctx.db.insert("conversationMembers", {
          conversationId: convId,
          userId: otherId,
          lastReadAt: 0,
          lastMessageAt: now + i,
        });
      }
    });

    const directConvId = await alice.asUser.mutation(
      api.messages.startConversation,
      { otherUserId: partner110.userId },
    );
    // Ponowne wywołanie startConversation przy >100 rozmowach nie tworzy duplikatu
    const sameConvId = await alice.asUser.mutation(
      api.messages.startConversation,
      { otherUserId: partner110.userId },
    );
    expect(sameConvId).toBe(directConvId);

    const seen = new Set<string>();
    let cursor: string | null = null;
    let isDone = false;
    while (!isDone) {
      const page: FunctionReturnType<typeof api.messages.listConversations> =
        await alice.asUser.query(api.messages.listConversations, {
          paginationOpts: { numItems: 40, cursor },
        });
      for (const conv of page.page) seen.add(conv._id);
      isDone = page.isDone;
      cursor = page.continueCursor;
    }
    expect(seen.size).toBe(110);
    expect(seen.has(directConvId)).toBe(true);
  });

  it("paginuje zadania powyżej 100 wpisów oraz obsługuje filtr ukończonych", async () => {
    const t = createTestConvex();
    const student = await createTestUser(t, { role: "student" });

    await t.run(async (ctx) => {
      for (let i = 1; i <= 115; i += 1) {
        await ctx.db.insert("userTasks", {
          userId: student.userId,
          title: `Zadanie ${i}`,
          dueDate: 1_000_000 + i * 1000,
          isCompleted: i <= 105,
          isUrgent: false,
        });
      }
    });

    const allTitles: string[] = [];
    let cursor: string | null = null;
    let isDone = false;
    while (!isDone) {
      const page: FunctionReturnType<typeof api.tasks.listMine> =
        await student.asUser.query(api.tasks.listMine, {
          paginationOpts: { numItems: 40, cursor },
        });
      allTitles.push(...page.page.map((item) => item.title));
      isDone = page.isDone;
      cursor = page.continueCursor;
    }
    expect(allTitles).toHaveLength(115);
    expect(allTitles[114]).toBe("Zadanie 115");

    const openOnly = await student.asUser.query(api.tasks.listMine, {
      isCompleted: false,
      paginationOpts: { numItems: 50, cursor: null },
    });
    expect(openOnly.page).toHaveLength(10);
    expect(openOnly.isDone).toBe(true);
  });

  it("zwraca wątki kursu i paginuje odpowiedzi na forum mimo ponad 100 nowszych wątków w niedostępnych kursach", async () => {
    const t = createTestConvex();
    const teacherA = await createTestUser(t, { role: "teacher" });
    const teacherB = await createTestUser(t, { role: "teacher" });
    const student = await createTestUser(t, { role: "student" });

    const courseA = await teacherA.asUser.mutation(api.courses.createCourse, {
      name: "Dostępny kurs",
      description: "Opis",
    });
    const courseB = await teacherB.asUser.mutation(api.courses.createCourse, {
      name: "Zamknięty kurs",
      description: "Opis",
    });
    await teacherA.asUser.mutation(api.courses.enrollStudent, {
      courseId: courseA,
      studentId: student.userId,
    });

    // Starsze wątki dostępne dla studenta
    const threadA = await student.asUser.mutation(api.forum.createPost, {
      courseId: courseA,
      title: "Wątek w dostępnym kursie",
      content: "Treść",
    });
    const generalThread = await student.asUser.mutation(api.forum.createPost, {
      title: "Wątek ogólny",
      content: "Treść ogólna",
    });

    // 120 nowszych wątków w zamkniętym kursie B (powyżej dawnego limitu 100)
    await t.run(async (ctx) => {
      const now = Date.now();
      for (let i = 0; i < 120; i += 1) {
        await ctx.db.insert("forumPosts", {
          userId: teacherB.userId,
          courseId: courseB,
          title: `Zamknięty wątek ${i}`,
          content: "Niedostępna treść",
          tags: [],
          replyCount: 0,
          updatedAt: now + i,
        });
      }
      // 115 odpowiedzi w wątku threadA
      for (let i = 0; i < 115; i += 1) {
        await ctx.db.insert("forumPosts", {
          userId: student.userId,
          courseId: courseA,
          parentPostId: threadA,
          title: `Re: ${i}`,
          content: `Odpowiedź ${i}`,
          tags: [],
          replyCount: 0,
          updatedAt: now + i,
        });
      }
    });

    // Widok „Wszystkie” widzi oba dostępne wątki
    const allVisible = await student.asUser.query(api.forum.listThreads, {
      paginationOpts: { numItems: 10, cursor: null },
    });
    expect(allVisible.page.map((p) => p._id).sort()).toEqual(
      [threadA, generalThread].sort(),
    );

    // Widok filtrowany po courseA też zwraca wątek bez skanowania 120 niedostępnych
    const courseFiltered = await student.asUser.query(api.forum.listThreads, {
      courseId: courseA,
      paginationOpts: { numItems: 10, cursor: null },
    });
    expect(courseFiltered.page).toHaveLength(1);
    expect(courseFiltered.page[0]?._id).toBe(threadA);

    // Paginacja odpowiedzi sięga poza 100
    let replyCount = 0;
    let cursor: string | null = null;
    let isDone = false;
    while (!isDone) {
      const page: FunctionReturnType<typeof api.forum.listReplies> =
        await student.asUser.query(api.forum.listReplies, {
          paginationOpts: { numItems: 50, cursor },
          threadId: threadA,
        });
      replyCount += page.page.length;
      isDone = page.isDone;
      cursor = page.continueCursor;
    }
    expect(replyCount).toBe(115);
  });

  it("wyszukiwanie globalne nie gubi dostępnych wyników przez niedostępne rekordy", async () => {
    const t = createTestConvex();
    const teacherA = await createTestUser(t, { role: "teacher" });
    const teacherB = await createTestUser(t, { role: "teacher" });
    const student = await createTestUser(t, { role: "student" });

    const accessibleCourse = await teacherA.asUser.mutation(
      api.courses.createCourse,
      {
        name: "Wykład z Algorytmiki",
        description: "Opis",
      },
    );
    await teacherA.asUser.mutation(api.courses.enrollStudent, {
      courseId: accessibleCourse,
      studentId: student.userId,
    });

    const closedCourse = await teacherB.asUser.mutation(
      api.courses.createCourse,
      {
        name: "Wykład Zamknięty Główny",
        description: "Opis",
      },
    );

    // 25 niedostępnych kursów, materiałów, ogłoszeń i wątków pasujących do hasła „Wykład”
    await t.run(async (ctx) => {
      const now = Date.now();
      for (let i = 0; i < 25; i += 1) {
        await ctx.db.insert("courses", {
          teacherId: teacherB.userId,
          name: `Wykład Zamknięty ${i}`,
          description: "Ukryty",
          startDate: now,
          endDate: now + 1000,
          updatedAt: now,
        });
        await ctx.db.insert("courseResources", {
          courseId: closedCourse,
          uploadedBy: teacherB.userId,
          title: `Wykład tajny plik ${i}`,
          description: "Ukryty",
        });
        await ctx.db.insert("courseAnnouncements", {
          courseId: closedCourse,
          createdBy: teacherB.userId,
          title: `Wykład tajne ogłoszenie ${i}`,
          content: "Ukryty",
        });
        await ctx.db.insert("forumPosts", {
          userId: teacherB.userId,
          courseId: closedCourse,
          title: `Wykład tajny wątek ${i}`,
          content: "Ukryty",
          tags: [],
          replyCount: 0,
          updatedAt: now,
        });
      }

      // Po jednym dostępnym rekordzie w kursie studenta
      await ctx.db.insert("courseResources", {
        courseId: accessibleCourse,
        uploadedBy: teacherA.userId,
        title: "Wykład dostępny plik",
        description: "Widoczny",
      });
      await ctx.db.insert("courseAnnouncements", {
        courseId: accessibleCourse,
        createdBy: teacherA.userId,
        title: "Wykład dostępne ogłoszenie",
        content: "Widoczne",
      });
      await ctx.db.insert("forumPosts", {
        userId: student.userId,
        courseId: accessibleCourse,
        title: "Wykład dostępny wątek",
        content: "Widoczny",
        tags: [],
        replyCount: 0,
        updatedAt: now,
      });
    });

    const results = await student.asUser.query(api.search.globalSearch, {
      term: "Wykład",
    });
    expect(results.courses.map((c) => c.label)).toEqual([
      "Wykład z Algorytmiki",
    ]);
    expect(results.resources.map((r) => r.label)).toEqual([
      "Wykład dostępny plik",
    ]);
    expect(results.announcements.map((a) => a.label)).toEqual([
      "Wykład dostępne ogłoszenie",
    ]);
    expect(results.forumPosts.map((f) => f.label)).toEqual([
      "Wykład dostępny wątek",
    ]);
  });

  it("powiadamia partiami ponad 300 uczestników kursu o nowym materiale", async () => {
    vi.useFakeTimers();
    const t = createTestConvex();
    const teacher = await createTestUser(t, { role: "teacher" });
    const courseId = await teacher.asUser.mutation(api.courses.createCourse, {
      name: "Duży wykład",
      description: "Ponad 300 studentów",
    });

    const storageId = await t.run(async (ctx) => {
      for (let i = 1; i <= 320; i += 1) {
        await ctx.db.insert("courseParticipants", {
          courseId,
          userId: `bulk-student-${i}`,
        });
      }
      return await ctx.storage.store(new Blob(["pdf"]));
    });

    await teacher.asUser.mutation(internal.materials.createCourseResource, {
      courseId,
      title: "Slajdy dla 320 osób",
      description: "Komplet",
      storageId,
      fileName: "slajdy.pdf",
    });

    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const notifiedUsers = new Set(
      await t.run(async (ctx) => {
        const ids = new Set<string>();
        for await (const row of ctx.db.query("notifications")) {
          ids.add(row.userId);
        }
        return Array.from(ids);
      }),
    );
    expect(notifiedUsers.size).toBe(320);
    expect(notifiedUsers.has("bulk-student-320")).toBe(true);
  });

  it("oznacza partiami jako przeczytane ponad 100 powiadomień", async () => {
    vi.useFakeTimers();
    const t = createTestConvex();
    const student = await createTestUser(t, { role: "student" });

    await t.run(async (ctx) => {
      for (let i = 0; i < 135; i += 1) {
        await ctx.db.insert("notifications", {
          userId: student.userId,
          type: "new_announcement",
          content: `Powiadomienie ${i}`,
          isRead: false,
        });
      }
    });

    const res = await student.asUser.mutation(api.notifications.markAllRead, {});
    expect(res.marked).toBe(100);
    expect(res.scheduledMore).toBe(true);

    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const unreadAfter = await student.asUser.query(
      api.notifications.unreadCount,
      {},
    );
    expect(unreadAfter.total).toBe(0);
    expect(unreadAfter.hasMore).toBe(false);
  });

  it("aktualizuje ocenę powyżej 50 wpisów bez tworzenia duplikatów", async () => {
    const t = createTestConvex();
    const teacher = await createTestUser(t, { role: "teacher" });
    const student = await createTestUser(t, { role: "student" });
    const courseId = await teacher.asUser.mutation(api.courses.createCourse, {
      name: "Laboratorium",
      description: "Dużo ocen",
    });
    await teacher.asUser.mutation(api.courses.enrollStudent, {
      courseId,
      studentId: student.userId,
    });

    await t.run(async (ctx) => {
      const now = Date.now();
      for (let i = 1; i <= 60; i += 1) {
        await ctx.db.insert("grades", {
          courseId,
          studentId: student.userId,
          gradedBy: teacher.userId,
          title: `Zadanie ${i}`,
          value: "4,0",
          updatedAt: now + i,
        });
      }
    });

    await teacher.asUser.mutation(api.grades.upsertGrade, {
      courseId,
      studentId: student.userId,
      title: "Zadanie 55",
      value: "5,0",
      comment: "Poprawione",
    });

    const grades = await student.asUser.query(
      api.grades.listMyGradesForCourse,
      { courseId },
    );
    expect(grades).toHaveLength(60);
    const matching = grades.filter((g) => g.title === "Zadanie 55");
    expect(matching).toHaveLength(1);
    expect(matching[0]?.value).toBe("5,0");
  });

  it("usuwa partiami wątek forum z ponad 500 odpowiedziami bez pozostawiania osieroconych rekordów", async () => {
    vi.useFakeTimers();
    const t = createTestConvex();
    const author = await createTestUser(t, { role: "student" });
    const threadId = await author.asUser.mutation(api.forum.createPost, {
      title: "Bardzo długi wątek",
      content: "Treść",
    });

    await t.run(async (ctx) => {
      const now = Date.now();
      for (let i = 0; i < 520; i += 1) {
        await ctx.db.insert("forumPosts", {
          userId: author.userId,
          parentPostId: threadId,
          title: `Re: ${i}`,
          content: `Odpowiedź ${i}`,
          tags: [],
          replyCount: 0,
          updatedAt: now + i,
        });
      }
    });

    await author.asUser.mutation(api.forum.deletePost, { postId: threadId });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    const remaining = await t.run(async (ctx) => {
      const rows = [];
      for await (const post of ctx.db.query("forumPosts")) {
        rows.push(post._id);
      }
      return rows;
    });
    expect(remaining).toHaveLength(0);
  });
});
