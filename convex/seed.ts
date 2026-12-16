import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalMutation } from "./_generated/server";

const DEMO_FACULTY = "Wydział Matematyki i Informatyki";
const DEMO_GROUP = "Grupa 2";

const courses = [
  {
    name: "Algorytmy i struktury danych",
    shortName: "Algorytmy",
    icon: "workflow",
    tone: "#9081ed",
    description: "Sortowanie, struktury drzewiaste i analiza złożoności.",
    files: [
      ["merge", "Sortowanie przez scalanie.pdf", "Wykład 6"],
      ["complexity", "Złożoność obliczeniowa.pdf", "Ćwiczenia · zestaw 5"],
      ["trees", "Drzewa binarne.pdf", "Wykład 5"],
      ["stacks", "Stosy i kolejki.pdf", "Ćwiczenia · zestaw 4"],
    ],
    event: "Kolokwium z algorytmów",
    location: "Sala 2.04",
    type: "exam",
    grade: { title: "Zestaw 4", value: "4,5" },
    content:
      "W sali 2.04 rozwiążemy zadania z sortowania i analizy złożoności. Można korzystać z jednej kartki A4 z notatkami.",
    question: "Czy trzeba znać sortowanie przez scalanie?",
    answer: "Tak, przećwicz też rozpisanie kolejnych etapów scalania.",
  },
  {
    name: "Bazy danych",
    shortName: "Bazy danych",
    icon: "database",
    tone: "#42b9a2",
    description: "Modelowanie relacji, język SQL i projektowanie schematów.",
    files: [
      [
        "project-2",
        "Projekt nr 2.pdf",
        "Oddaj raport i link do repozytorium do piątku.",
      ],
    ],
    event: "Oddanie projektu nr 2",
    location: "Sala 3.12",
    type: "assignment",
    grade: { title: "Projekt nr 1", value: "5,0" },
    content:
      "Do projektu dołączcie diagram relacji oraz skrypt SQL z przykładowymi danymi.",
    question: "Czy można oddać projekt w parach?",
    answer: "Tak, wpiszcie obie osoby na stronie tytułowej.",
  },
  {
    name: "Analiza matematyczna",
    shortName: "Analiza mat.",
    icon: "sigma",
    tone: "#81a8f9",
    description: "Granice, pochodne i rachunek całkowy.",
    files: [
      ["integrals", "Całki oznaczone.pdf", "Zadania do samodzielnego rozwiązania"],
    ],
    event: "Wykład o całkowaniu przez części",
    location: "Aula B",
    type: "lecture",
    grade: { title: "Kolokwium nr 1", value: "4,0" },
    content:
      "Spotykamy się w auli B. Przed zajęciami powtórzcie wzory na pochodne iloczynu.",
    question: "Jak przygotować się do wykładu o całkach?",
    answer: "Zacznij od trzech pierwszych przykładów z materiałów do wykładu.",
  },
] as const;

// npx convex run seed:populate
export const populate = internalMutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const now = Date.now();
    const adapter = components.betterAuth.adapter;
    const people = [
      { name: "dr Anna Mazur", role: "teacher" as const },
      { name: "dr Michał Lis", role: "teacher" as const },
      { name: "prof. Adam Nowak", role: "teacher" as const },
      { name: "Ola Bąk", role: "student" as const },
      { name: "Jan Kot", role: "student" as const },
      { name: "Ewa Wrona", role: "student" as const },
      { name: "Piotr Maj", role: "student" as const },
      { name: "Dziekanat WMI", role: "admin" as const },
    ];
    const teachers: string[] = [];
    const students: string[] = [];
    let adminId = "";

    for (const [i, person] of people.entries()) {
      const email = `portal-demo-${i}@example.invalid`;
      const existing = await ctx.runQuery(adapter.findOne, {
        model: "user",
        where: [{ field: "email", value: email }],
      });
      if (existing) {
        if (i === 0) return "Dane przykładowe już istnieją.";
        throw new Error("Adres demonstracyjny jest już zajęty.");
      }
      const user = await ctx.runMutation(adapter.create, {
        input: {
          model: "user",
          data: {
            name: person.name,
            email,
            emailVerified: false,
            createdAt: now,
            updatedAt: now,
          },
        },
      });
      const id = String(user._id);
      if (person.role === "teacher") teachers.push(id);
      else if (person.role === "student") students.push(id);
      else adminId = id;

      await ctx.db.insert("userProfiles", {
        userId: id,
        role: person.role,
        dateOfBirth: Date.UTC(
          person.role === "student" ? 2001 + i : 1978 + i,
          i % 12,
          12,
        ),
        faculty: DEMO_FACULTY,
        group: person.role === "student" ? DEMO_GROUP : undefined,
        studyYear: person.role === "student" ? 3 : undefined,
      });
    }

    const day = 86400000;
    const today = Math.floor(now / day) * day;

    // Ogólnouczelniane ogłoszenia (bez courseId)
    await ctx.db.insert("courseAnnouncements", {
      createdBy: adminId,
      authorLabel: "Dziekanat",
      title: "Godziny pracy dziekanatu",
      content:
        "W najbliższy wtorek dziekanat będzie czynny wyjątkowo od 10:00 do 14:00.",
    });
    await ctx.db.insert("courseAnnouncements", {
      createdBy: adminId,
      authorLabel: "Koło programistów",
      title: "Zapisy na warsztaty z Git",
      content:
        "Spotykamy się w czwartek o 16:00 w sali 2.12. Zabierz własny laptop.",
    });
    await ctx.db.insert("courseAnnouncements", {
      createdBy: adminId,
      authorLabel: "Samorząd",
      title: "Game Jam w auli A",
      content: "Start o 17:00. Zespoły można skompletować na miejscu.",
    });

    for (const [i, course] of courses.entries()) {
      const teacherId = teachers[i];
      const courseId = await ctx.db.insert("courses", {
        teacherId,
        isDemo: true,
        name: course.name,
        shortName: course.shortName,
        icon: course.icon,
        tone: course.tone,
        group: DEMO_GROUP,
        description: course.description,
        startDate: today - 60 * day,
        endDate: today + 60 * day,
        updatedAt: now,
      });
      for (const [file, title, description] of course.files) {
        await ctx.db.insert("courseResources", {
          courseId,
          uploadedBy: teacherId,
          title,
          description,
          fileName: title,
          mimeType: "application/pdf",
          fileUrl: `/materials/${file}.pdf`,
        });
      }
      const startDate = today + (i + 1) * day + 9 * 3600000;
      const eventId = await ctx.db.insert("calendarEvents", {
        createdBy: teacherId,
        courseId,
        title: course.event,
        description: course.content,
        location: course.location,
        startDate,
        endDate: startDate + 90 * 60000,
        type: course.type,
      });
      await ctx.db.insert("courseAnnouncements", {
        courseId,
        createdBy: teacherId,
        title: course.event,
        content: course.content,
        linkedEventId: eventId,
      });
      await ctx.db.insert("eventParticipants", { eventId, userId: teacherId });
      for (const userId of students) {
        await ctx.db.insert("courseParticipants", { courseId, userId });
        await ctx.db.insert("eventParticipants", { eventId, userId });
        await ctx.db.insert("grades", {
          courseId,
          studentId: userId,
          gradedBy: teacherId,
          title: course.grade.title,
          value: course.grade.value,
          updatedAt: now,
        });
        await ctx.db.insert("userTasks", {
          userId,
          courseId,
          courseLabel: course.shortName,
          title: course.event,
          dueDate: startDate,
          isCompleted: false,
          isUrgent: i === 0,
        });
        await ctx.db.insert("notifications", {
          userId,
          type: "new_material",
          content: `${course.shortName} · ${course.files[0][1]}`,
          href: `/courses?room=${courseId}`,
          isRead: i === 0,
        });
      }
      const parentPostId = await ctx.db.insert("forumPosts", {
        userId: students[i],
        courseId,
        title: course.question,
        content: `Przygotowuję się do wydarzenia „${course.event}”. ${course.question}`,
        tags: [course.shortName],
        replyCount: 1,
        updatedAt: now,
      });
      await ctx.db.insert("forumPosts", {
        userId: teacherId,
        courseId,
        parentPostId,
        title: `Re: ${course.question}`,
        content: course.answer,
        tags: [course.shortName],
        replyCount: 0,
        updatedAt: now,
      });
      await ctx.db.insert("notifications", {
        userId: students[i],
        type: "forum_reply",
        content: `Nowa odpowiedź w wątku „${course.question}”`,
        href: "/forum",
        isRead: false,
      });
      const messages = [
        `Masz chwilę na wspólną naukę? Chodzi o przedmiot „${course.name}”.`,
        "Jasne, o 16 w bibliotece?",
        "Pasuje, zarezerwuję stolik.",
      ];
      const conversationId = await ctx.db.insert("conversations", {
        directKey: [...[students[3], students[i]]].sort().join(":"),
        lastMessageAt: now - (courses.length - i) * 600000,
        lastMessagePreview: messages[messages.length - 1],
      });
      const pair = [students[3], students[i]];
      for (const userId of pair) {
        await ctx.db.insert("conversationMembers", {
          conversationId,
          userId,
          lastReadAt: userId === pair[0] ? now : 0,
          lastMessageAt: now - (courses.length - i) * 600000,
        });
      }
      for (const [j, content] of messages.entries()) {
        await ctx.db.insert("messages", {
          conversationId,
          userId: pair[j % 2],
          content,
        });
      }
      await ctx.db.insert("notifications", {
        userId: pair[1],
        type: "new_message",
        content: messages[2],
        href: "/messages",
        isRead: false,
      });
    }
    return "Dodano dane przykładowe.";
  },
});

// Przypisanie istniejącego konta (np. założonego lokalnie) wyłącznie do kursów demo.
// npx convex run seed:attachUserByEmail '{"email":"test@student.pl"}'
export const attachUserByEmail = internalMutation({
  args: { email: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    const authUser = (await ctx.runQuery(
      components.betterAuth.adapter.findOne,
      {
        model: "user",
        where: [{ field: "email", value: args.email }],
      },
    )) as { _id: string } | null;
    if (!authUser) throw new Error("Nie znaleziono użytkownika o tym adresie.");

    const userId = String(authUser._id);
    const existingCourses = await ctx.db
      .query("courses")
      .withIndex("by_isDemo", (q) => q.eq("isDemo", true))
      .take(courses.length);
    for (const course of existingCourses) {
      const enrolled = await ctx.db
        .query("courseParticipants")
        .withIndex("by_courseId_and_userId", (q) =>
          q.eq("courseId", course._id).eq("userId", userId),
        )
        .first();
      if (!enrolled) {
        await ctx.db.insert("courseParticipants", {
          courseId: course._id,
          userId,
        });
      }
    }
    return `Przypisano użytkownika do ${existingCourses.length} przedmiotów.`;
  },
});
