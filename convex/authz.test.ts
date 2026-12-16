import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import { createTestConvex, createTestUser } from "./test.setup";

describe("Autoryzacja, RBAC i izolacja danych w Convex", () => {
  beforeEach(() => {
    vi.stubEnv("SITE_URL", "http://localhost:3000");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("obsługuje brak sesji i wygasłą sesję (UNAUTHENTICATED oraz bezpieczne null w profiles.me)", async () => {
    const t = createTestConvex();

    // Publiczne zapytanie profilu bez sesji zwraca null zamiast rzucać wyjątek
    expect(await t.query(api.profiles.me, {})).toBeNull();
    expect(await t.query(api.auth.getCurrentUser, {})).toBeNull();

    // Chronione zapytania i mutacje odrzucają niezalogowanych
    await expect(
      t.query(api.calendar.listRange, { fromMs: 0, toMs: 10_000 }),
    ).rejects.toThrow();
    await expect(
      t.query(api.tasks.listMine, {
        paginationOpts: { numItems: 20, cursor: null },
      }),
    ).rejects.toThrow();
    await expect(t.query(api.courses.listMyCourses, {})).rejects.toThrow();
    await expect(
      t.query(api.messages.listConversations, {
        paginationOpts: { numItems: 20, cursor: null },
      }),
    ).rejects.toThrow();
    await expect(
      t.mutation(api.calendar.createPersonalEvent, {
        title: "Test",
        startDate: 1000,
        endDate: 2000,
      }),
    ).rejects.toThrow();

    // Wygasła sesja jest traktowana jako brak autoryzacji
    const expired = await createTestUser(t, {
      role: "student",
      expiredSession: true,
    });
    expect(await expired.asUser.query(api.profiles.me, {})).toBeNull();
    await expect(
      expired.asUser.query(api.tasks.listMine, {
        paginationOpts: { numItems: 20, cursor: null },
      }),
    ).rejects.toThrow();
  });

  it("egzekwuje izolację zadań, wydarzeń osobistych, plików osobistych i powiadomień między studentami", async () => {
    const t = createTestConvex();
    const studentA = await createTestUser(t, {
      name: "Student A",
      role: "student",
    });
    const studentB = await createTestUser(t, {
      name: "Student B",
      role: "student",
    });

    // Wydarzenie osobiste studenta A
    const eventId = await studentA.asUser.mutation(
      api.calendar.createPersonalEvent,
      {
        title: "Prywatna nauka A",
        startDate: 10_000,
        endDate: 20_000,
      },
    );

    const rangeA = await studentA.asUser.query(api.calendar.listRange, {
      fromMs: 0,
      toMs: 30_000,
    });
    const rangeB = await studentB.asUser.query(api.calendar.listRange, {
      fromMs: 0,
      toMs: 30_000,
    });
    expect(rangeA).toHaveLength(1);
    expect(rangeB).toHaveLength(0);

    // Student B nie może edytować, usunąć ani podpiąć prywatnego wydarzenia studenta A
    await expect(
      studentB.asUser.mutation(api.calendar.updateEvent, {
        eventId,
        title: "Przejęte",
        startDate: 10_000,
        endDate: 25_000,
      }),
    ).rejects.toThrow();
    await expect(
      studentB.asUser.mutation(api.calendar.deleteEvent, { eventId }),
    ).rejects.toThrow();

    const eventB = await studentB.asUser.mutation(
      api.calendar.createPersonalEvent,
      {
        title: "Wydarzenie B",
        startDate: 15_000,
        endDate: 25_000,
      },
    );
    await expect(
      studentB.asUser.mutation(api.calendar.linkEvents, {
        eventId: eventB,
        linkedEventIds: [eventId],
      }),
    ).rejects.toThrow();

    // Zadania studenta A są chronione przed studentem B
    const taskId = await studentA.asUser.mutation(api.tasks.create, {
      title: "Zadanie A",
      dueDate: 50_000,
    });
    await expect(
      studentB.asUser.mutation(api.tasks.toggleCompleted, { taskId }),
    ).rejects.toThrow();
    await expect(
      studentB.asUser.mutation(api.tasks.remove, { taskId }),
    ).rejects.toThrow();

    // Pliki osobiste studenta A są chronione przed studentem B
    const upload = {
      method: "POST",
      headers: { "X-File-Name": "notatki.txt" },
      body: "notatki",
    };
    expect((await t.fetch("/files", upload)).status).toBe(401);
    expect((await studentA.asUser.fetch("/files", upload)).status).toBe(201);
    const files = await studentA.asUser.query(
      api.materials.listPersonalFiles,
      {},
    );
    expect(files).toHaveLength(1);
    const fileId = files[0]._id;
    const url = "/files?personal=" + fileId;
    expect(files[0].url).toBe("/api" + url);
    expect(await (await studentA.asUser.fetch(url)).text()).toBe("notatki");
    expect((await studentB.asUser.fetch(url)).status).toBe(404);
    expect((await t.fetch(url)).status).toBe(404);
    expect(
      await studentB.asUser.query(api.materials.listPersonalFiles, {}),
    ).toHaveLength(0);
    await expect(
      studentB.asUser.mutation(api.materials.deletePersonalFile, { fileId }),
    ).rejects.toThrow();
  });

  it("weryfikuje uprawnienia przed zapisem i przyjmuje wyłącznie treść nowego pliku", async () => {
    const t = createTestConvex();
    const owner = await createTestUser(t);
    const preflight = await t.fetch("/files", { method: "OPTIONS" });
    expect(preflight.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:3000",
    );
    const headers = { "X-File-Name": encodeURIComponent("załącznik.txt") };
    const upload = { method: "POST", headers, body: "zawartość" };
    expect(
      (
        await owner.asUser.fetch("/files", {
          ...upload,
          headers: { ...headers, "Content-Length": "30000000" },
        })
      ).status,
    ).toBe(413);
    expect((await owner.asUser.fetch("/files", upload)).status).toBe(201);
    const [file] = await owner.asUser.query(
      api.materials.listPersonalFiles,
      {},
    );
    expect(file.fileName).toBe("załącznik.txt");
    const response = await owner.asUser.fetch("/files?personal=" + file._id);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("content-disposition")).toContain("attachment");
    expect(await response.text()).toBe("zawartość");
  });

  it("usuwa obiekt Storage dopiero po odpięciu ostatniej starej referencji", async () => {
    const t = createTestConvex();
    const a = await createTestUser(t);
    const b = await createTestUser(t);
    const { storageId, first, second } = await t.run(async (ctx) => {
      const storageId = await ctx.storage.store(new Blob(["plik"]));
      const data = {
        storageId,
        fileName: "plik",
        sizeBytes: 4,
        mimeType: "text/plain",
      };
      const first = await ctx.db.insert("personalFiles", {
        ...data,
        userId: a.userId,
      });
      const second = await ctx.db.insert("personalFiles", {
        ...data,
        userId: b.userId,
      });
      return { storageId, first, second };
    });
    await a.asUser.mutation(api.materials.deletePersonalFile, {
      fileId: first,
    });
    expect(
      await (await b.asUser.fetch("/files?personal=" + second)).text(),
    ).toBe("plik");
    await b.asUser.mutation(api.materials.deletePersonalFile, {
      fileId: second,
    });
    expect(
      await t.run((ctx) => ctx.db.system.get("_storage", storageId)),
    ).toBeNull();
  });

  it("egzekwuje RBAC i własność kontenera dla kursów, materiałów, ogłoszeń i ocen", async () => {
    const t = createTestConvex();
    const teacherA = await createTestUser(t, { name: "dr A", role: "teacher" });
    const teacherB = await createTestUser(t, { name: "dr B", role: "teacher" });
    const enrolled = await createTestUser(t, {
      name: "Zapisany",
      role: "student",
    });
    const outsider = await createTestUser(t, {
      name: "Niezapisany",
      role: "student",
    });
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });

    // Student nie może tworzyć kursów
    await expect(
      enrolled.asUser.mutation(api.courses.createCourse, {
        name: "Nielegalny kurs",
        description: "Brak uprawnień",
      }),
    ).rejects.toThrow();

    // Nauczyciel A tworzy kurs i zapisuje jednego studenta
    const courseId = await teacherA.asUser.mutation(api.courses.createCourse, {
      name: "Algorytmy",
      description: "Struktury danych",
    });
    await teacherA.asUser.mutation(api.courses.enrollStudent, {
      courseId,
      studentId: enrolled.userId,
    });

    // Nauczyciel B nie może zarządzać kursem nauczyciela A (parent-container check)
    await expect(
      teacherB.asUser.mutation(api.courses.enrollStudent, {
        courseId,
        studentId: outsider.userId,
      }),
    ).rejects.toThrow();
    await expect(
      teacherB.asUser.mutation(api.announcements.create, {
        courseId,
        title: "Cudzy kurs",
        content: "Próba zapisu",
      }),
    ).rejects.toThrow();

    // Tylko admin może publikować ogłoszenia ogólnouczelniane (courseId = undefined)
    await expect(
      teacherA.asUser.mutation(api.announcements.create, {
        title: "Ogłoszenie bez kursu",
        content: "Nauczyciel nie może",
      }),
    ).rejects.toThrow();
    const globalAnnId = await admin.asUser.mutation(api.announcements.create, {
      title: "Komunikat dziekanatu",
      content: "Treść",
    });
    expect(globalAnnId).toBeDefined();
    const feed = await admin.asUser.query(api.announcements.listFeed, {
      limit: 10,
    });
    expect(feed.find((a) => a._id === globalAnnId)?.author).toBe("Admin");

    // Zapisany student ma dostęp do kursu, niezapisany jest odrzucany
    const details = await enrolled.asUser.query(api.courses.getCourseDetails, {
      courseId,
    });
    expect(details.name).toBe("Algorytmy");
    expect(details.participants).toEqual([]); // brak wycieku listy e-maili dla studenta

    await expect(
      outsider.asUser.query(api.courses.getCourseDetails, { courseId }),
    ).rejects.toThrow();

    // Nauczyciel A dodaje materiał -> zapisany może go polubić, niezapisany nie
    const upload = {
      method: "POST",
      headers: {
        "X-Course-Id": courseId,
        "X-File-Title": encodeURIComponent("Wykład 1"),
        "X-File-Name": "wyklad1.pdf",
        "Content-Type": "application/pdf",
      },
      body: "%PDF-1.4",
    };
    expect((await teacherB.asUser.fetch("/files", upload)).status).toBe(403);
    expect((await enrolled.asUser.fetch("/files", upload)).status).toBe(403);
    expect((await teacherA.asUser.fetch("/files", upload)).status).toBe(201);
    const [resource] = await enrolled.asUser.query(api.materials.listByCourse, {
      courseId,
    });
    const resourceId = resource._id;
    const url = "/files?resource=" + resourceId;
    expect(resource.url).toBe("/api" + url);
    expect(await (await enrolled.asUser.fetch(url)).text()).toBe("%PDF-1.4");
    expect((await outsider.asUser.fetch(url)).status).toBe(404);
    expect(
      await enrolled.asUser.mutation(api.materials.toggleFavorite, {
        resourceId,
      }),
    ).toBe(true);
    await expect(
      outsider.asUser.mutation(api.materials.toggleFavorite, { resourceId }),
    ).rejects.toThrow();

    // Wystawianie ocen: tylko prowadzący kursu (lub admin) i tylko dla zapisanego studenta
    await expect(
      enrolled.asUser.mutation(api.grades.upsertGrade, {
        courseId,
        studentId: enrolled.userId,
        title: "Kolokwium",
        value: "5,0",
      }),
    ).rejects.toThrow();
    await expect(
      teacherA.asUser.mutation(api.grades.upsertGrade, {
        courseId,
        studentId: outsider.userId,
        title: "Kolokwium",
        value: "5,0",
      }),
    ).rejects.toThrow();

    await teacherA.asUser.mutation(api.grades.upsertGrade, {
      courseId,
      studentId: enrolled.userId,
      title: "Kolokwium 1",
      value: "4,5",
    });
    const grades = await enrolled.asUser.query(
      api.grades.listMyGradesForCourse,
      {
        courseId,
      },
    );
    expect(grades).toHaveLength(1);
    expect(grades[0]?.value).toBe("4,5");
    await teacherA.asUser.mutation(api.courses.unenrollStudent, {
      courseId,
      studentId: enrolled.userId,
    });
    expect((await enrolled.asUser.fetch(url)).status).toBe(404);
  });

  it("egzekwuje prywatność wiadomości oraz zasady edycji i moderacji na forum", async () => {
    const t = createTestConvex();
    const alice = await createTestUser(t, { name: "Alicja", role: "student" });
    const bob = await createTestUser(t, { name: "Bartek", role: "student" });
    const eve = await createTestUser(t, { name: "Ewa", role: "student" });
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });

    // Rozmowa 1:1 pomiędzy Alicją i Bartkiem
    const convId = await alice.asUser.mutation(api.messages.startConversation, {
      otherUserId: bob.userId,
    });
    // Ponowne uruchomienie zwraca istniejącą rozmowę
    const sameConvId = await bob.asUser.mutation(
      api.messages.startConversation,
      {
        otherUserId: alice.userId,
      },
    );
    expect(sameConvId).toBe(convId);

    await alice.asUser.mutation(api.messages.sendMessage, {
      conversationId: convId,
      content: "Tajna wiadomość",
    });

    // Osoba trzecia (Ewa) nie może czytać ani wysyłać wiadomości w rozmowie Alicji i Bartka
    await expect(
      eve.asUser.query(api.messages.listMessages, {
        conversationId: convId,
        paginationOpts: { numItems: 10, cursor: null },
      }),
    ).rejects.toThrow();
    await expect(
      eve.asUser.mutation(api.messages.sendMessage, {
        conversationId: convId,
        content: "Włamanie",
      }),
    ).rejects.toThrow();

    // Powiadomienie Bartka nie może być oznaczone jako przeczytane przez Ewę
    const bobNotifs = await bob.asUser.query(api.notifications.listMine, {});
    expect(bobNotifs).toHaveLength(1);
    await expect(
      eve.asUser.mutation(api.notifications.markRead, {
        notificationId: bobNotifs[0]._id,
      }),
    ).rejects.toThrow();

    // Forum: Alicja tworzy wątek, Bartek odpowiada, Ewa nie może usunąć, Admin może moderować
    const threadId = await alice.asUser.mutation(api.forum.createPost, {
      title: "Wątek testowy",
      content: "Treść pytania",
      tags: ["Test"],
    });
    await bob.asUser.mutation(api.forum.createPost, {
      parentPostId: threadId,
      title: "Re: Wątek testowy",
      content: "Odpowiedź Bartka",
    });

    await expect(
      eve.asUser.mutation(api.forum.deletePost, { postId: threadId }),
    ).rejects.toThrow();

    // Admin usuwa wątek wraz z odpowiedziami
    await admin.asUser.mutation(api.forum.deletePost, { postId: threadId });
    const remainingPosts = await t.run(async (ctx) =>
      ctx.db.query("forumPosts").take(20),
    );
    expect(remainingPosts).toHaveLength(0);
  });

  it("chroni prywatne awatary przez /files?avatar oraz filtruje nieprawidłowe fileUrl", async () => {
    const t = createTestConvex();
    const owner = await createTestUser(t, { name: "Właściciel", role: "student" });
    const other = await createTestUser(t, { name: "Inny", role: "student" });

    await t.run(async (ctx) => {
      const avatarId = await ctx.storage.store(
        new Blob(["PNGDATA"], { type: "image/png" }),
      );
      await ctx.db.patch(owner.profileId!, { avatarStorageId: avatarId });
    });

    const me = await owner.asUser.query(api.profiles.me, {});
    expect(me?.avatarUrl).toBe(
      `/api/files?avatar=${encodeURIComponent(owner.userId)}`,
    );

    const okRes = await owner.asUser.fetch(`/files?avatar=${owner.userId}`);
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("image/png");
    expect(okRes.headers.get("content-disposition")).toContain("inline");
    expect(okRes.headers.get("cache-control")).toContain("no-store");
    expect(await okRes.text()).toBe("PNGDATA");

    expect((await other.asUser.fetch(`/files?avatar=${owner.userId}`)).status).toBe(404);
    expect((await t.fetch(`/files?avatar=${owner.userId}`)).status).toBe(404);

    // Niezaufane zewnętrzne fileUrl nie są zwracane
    const teacher = await createTestUser(t, { role: "teacher" });
    const courseId = await teacher.asUser.mutation(api.courses.createCourse, {
      name: "Sieci",
      description: "Opis",
    });
    await t.run(async (ctx) => {
      await ctx.db.insert("courseResources", {
        courseId,
        uploadedBy: teacher.userId,
        title: "Zły link",
        description: "Opis",
        fileUrl: "https://evil.invalid/leak.pdf",
      });
    });
    const list = await teacher.asUser.query(api.materials.listByCourse, {
      courseId,
    });
    expect(list[0]?.url).toBeNull();
  });

  it("weryfikuje istnienie i rolę studenta w enrollStudent oraz powiązania wydarzeń w announcements.create", async () => {
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const teacher = await createTestUser(t, { name: "dr Kowalski", role: "teacher" });
    const otherTeacher = await createTestUser(t, { name: "dr Nowak", role: "teacher" });
    const student = await createTestUser(t, { name: "Student", role: "student" });
    const noProfile = await createTestUser(t, {
      name: "Bez Profilu",
      skipProfile: true,
    });

    const courseA = await teacher.asUser.mutation(api.courses.createCourse, {
      name: "Kurs A",
      description: "Opis A",
    });
    const courseB = await otherTeacher.asUser.mutation(api.courses.createCourse, {
      name: "Kurs B",
      description: "Opis B",
    });

    // enrollStudent odrzuca nieistniejącego użytkownika, konto bez profilu, prowadzącego i admina
    await expect(
      teacher.asUser.mutation(api.courses.enrollStudent, {
        courseId: courseA,
        studentId: "nieistniejacy-id",
      }),
    ).rejects.toThrow();
    await expect(
      teacher.asUser.mutation(api.courses.enrollStudent, {
        courseId: courseA,
        studentId: noProfile.userId,
      }),
    ).rejects.toThrow();
    await expect(
      teacher.asUser.mutation(api.courses.enrollStudent, {
        courseId: courseA,
        studentId: otherTeacher.userId,
      }),
    ).rejects.toThrow();
    await expect(
      teacher.asUser.mutation(api.courses.enrollStudent, {
        courseId: courseA,
        studentId: admin.userId,
      }),
    ).rejects.toThrow();

    // Poprawny student zostaje zapisany
    await teacher.asUser.mutation(api.courses.enrollStudent, {
      courseId: courseA,
      studentId: student.userId,
    });

    // announcements.create sprawdza powiązane wydarzenie
    const eventA = await teacher.asUser.mutation(api.calendar.createCourseEvent, {
      courseId: courseA,
      title: "Kolokwium A",
      description: "Opis",
      startDate: 1000,
      endDate: 2000,
      type: "exam",
    });
    const eventB = await otherTeacher.asUser.mutation(
      api.calendar.createCourseEvent,
      {
        courseId: courseB,
        title: "Kolokwium B",
        description: "Opis",
        startDate: 1000,
        endDate: 2000,
        type: "exam",
      },
    );
    const personalEv = await teacher.asUser.mutation(
      api.calendar.createPersonalEvent,
      {
        title: "Prywatne",
        startDate: 1000,
        endDate: 2000,
      },
    );

    // Zgodne wydarzenie z tego samego kursu przechodzi
    await expect(
      teacher.asUser.mutation(api.announcements.create, {
        courseId: courseA,
        title: "Przypomnienie",
        content: "Treść",
        linkedEventId: eventA,
      }),
    ).resolves.toBeDefined();

    // Wydarzenie z innego kursu lub osobiste jest odrzucane
    await expect(
      teacher.asUser.mutation(api.announcements.create, {
        courseId: courseA,
        title: "Błędny kurs",
        content: "Treść",
        linkedEventId: eventB,
      }),
    ).rejects.toThrow();
    await expect(
      teacher.asUser.mutation(api.announcements.create, {
        courseId: courseA,
        title: "Prywatne wydarzenie",
        content: "Treść",
        linkedEventId: personalEv,
      }),
    ).rejects.toThrow();

    // Ogłoszenie ogólnouczelniane nie może podpinać wydarzenia kursu ani prywatnego
    await expect(
      admin.asUser.mutation(api.announcements.create, {
        title: "Globalne z eventem",
        content: "Treść",
        linkedEventId: eventA,
      }),
    ).rejects.toThrow();
  });

  it("blokuje edycję i usuwanie wpisów forum po wypisaniu autora z kursu oraz odbiera uprawnienia po degradacji prowadzącego", async () => {
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const teacher = await createTestUser(t, { name: "dr Jan", role: "teacher" });
    const student = await createTestUser(t, {
      name: "Studentka",
      email: "studentka@uczelnia.invalid",
      role: "student",
    });

    const courseId = await teacher.asUser.mutation(api.courses.createCourse, {
      name: "Programowanie",
      description: "Kurs",
    });
    await teacher.asUser.mutation(api.courses.enrollStudent, {
      courseId,
      studentId: student.userId,
    });

    await teacher.asUser.mutation(api.calendar.createCourseEvent, {
      courseId,
      title: "Wykład 1",
      description: "Sala 1",
      startDate: 10_000,
      endDate: 20_000,
      type: "lecture",
    });

    // Studentka tworzy wątek na forum kursu
    const threadId = await student.asUser.mutation(api.forum.createPost, {
      courseId,
      title: "Pytanie z kursu",
      content: "Pierwotna treść",
    });

    // Po wypisaniu studentki traci ona możliwość edycji i usunięcia własnego wątku w kursie
    await teacher.asUser.mutation(api.courses.unenrollStudent, {
      courseId,
      studentId: student.userId,
    });
    await expect(
      student.asUser.query(api.forum.getThreadWithReplies, { threadId }),
    ).rejects.toThrow();
    await expect(
      student.asUser.mutation(api.forum.updatePost, {
        postId: threadId,
        content: "Próba edycji po wypisaniu",
      }),
    ).rejects.toThrow();
    await expect(
      student.asUser.mutation(api.forum.deletePost, { postId: threadId }),
    ).rejects.toThrow();

    // Admin nadal może zmoderować/usunąć ten wątek
    await admin.asUser.mutation(api.forum.deletePost, { postId: threadId });

    // Ponownie zapisz studentkę, następnie zdegraduj prowadzącego do studenta
    await teacher.asUser.mutation(api.courses.enrollStudent, {
      courseId,
      studentId: student.userId,
    });
    await admin.asUser.mutation(api.users.updateUserRole, {
      targetUserId: teacher.userId,
      role: "student",
    });

    // Zdegradowany prowadzący traci dostęp do szczegółów kursu, listy e-maili uczestników i wydarzeń kursu
    const demotedCourses = await teacher.asUser.query(
      api.courses.listMyCourses,
      {},
    );
    expect(demotedCourses.courses).toHaveLength(0);
    await expect(
      teacher.asUser.query(api.courses.getCourseDetails, { courseId }),
    ).rejects.toThrow();
    const demotedEvents = await teacher.asUser.query(api.calendar.listRange, {
      fromMs: 0,
      toMs: 30_000,
    });
    expect(demotedEvents).toHaveLength(0);

    // Nawet jeśli w bazie istniałby kurs ze starym teacherId zdegradowanej osoby,
    // canManageCourse nadal odmawia dostępu bez aktywnej roli teacher/admin
    await t.run(async (ctx) => {
      await ctx.db.patch(courseId, { teacherId: teacher.userId });
    });
    await expect(
      teacher.asUser.query(api.courses.getCourseDetails, { courseId }),
    ).rejects.toThrow();
  });

  it("egzekwuje RBAC w listCourseParticipants, listEnrollableStudents i reassignTeacher", async () => {
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const teacherA = await createTestUser(t, { name: "dr A", role: "teacher" });
    const teacherB = await createTestUser(t, { name: "dr B", role: "teacher" });
    const student = await createTestUser(t, { name: "Student", role: "student" });

    const courseId = await teacherA.asUser.mutation(api.courses.createCourse, {
      name: "Systemy operacyjne",
      description: "Opis",
    });

    const page = { numItems: 20, cursor: null };
    // Student i obcy prowadzący nie mają dostępu do list zarządzania zapisami
    await expect(
      student.asUser.query(api.courses.listCourseParticipants, {
        courseId,
        paginationOpts: page,
      }),
    ).rejects.toThrow();
    await expect(
      teacherB.asUser.query(api.courses.listEnrollableStudents, {
        courseId,
        paginationOpts: page,
      }),
    ).rejects.toThrow();

    // Właściwy prowadzący widzi studenta do zapisania, zapisuje go i widzi na liście uczestników
    const before = await teacherA.asUser.query(
      api.courses.listEnrollableStudents,
      { courseId, paginationOpts: page },
    );
    expect(before.page).toEqual([
      expect.objectContaining({
        userId: student.userId,
        isEnrolled: false,
      }),
    ]);

    await teacherA.asUser.mutation(api.courses.enrollStudent, {
      courseId,
      studentId: student.userId,
    });

    const participants = await teacherA.asUser.query(
      api.courses.listCourseParticipants,
      { courseId, paginationOpts: page },
    );
    expect(participants.page.map((p) => p.userId)).toEqual([student.userId]);

    // Tylko admin może zmienić prowadzącego i nie może przypisać studenta jako prowadzącego
    await expect(
      teacherA.asUser.mutation(api.courses.reassignTeacher, {
        courseId,
        teacherId: teacherB.userId,
      }),
    ).rejects.toThrow();
    await expect(
      admin.asUser.mutation(api.courses.reassignTeacher, {
        courseId,
        teacherId: student.userId,
      }),
    ).rejects.toThrow();

    await admin.asUser.mutation(api.courses.reassignTeacher, {
      courseId,
      teacherId: teacherB.userId,
    });
    // Po przekazaniu kursu dr A traci uprawnienia zarządzania, a dr B je zyskuje
    await expect(
      teacherA.asUser.query(api.courses.listCourseParticipants, {
        courseId,
        paginationOpts: page,
      }),
    ).rejects.toThrow();
    const byNewTeacher = await teacherB.asUser.query(
      api.courses.listCourseParticipants,
      { courseId, paginationOpts: page },
    );
    expect(byNewTeacher.page.map((p) => p.userId)).toEqual([student.userId]);
  });
});
