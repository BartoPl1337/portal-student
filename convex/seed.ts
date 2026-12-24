import { components } from "./_generated/api";
import { internalMutation } from "./_generated/server";

const courses = [
  {
    name: "Algorytmy i struktury danych",
    description: "Sortowanie, struktury drzewiaste i analiza złożoności.",
    files: [
      ["merge", "Sortowanie przez scalanie"],
      ["complexity", "Złożoność obliczeniowa"],
      ["trees", "Drzewa binarne"],
      ["stacks", "Stosy i kolejki"],
    ],
    event: "Kolokwium z algorytmów",
    location: "2.04",
    assessment: {
      title: "Zestaw 4",
      grade: 4.5,
      comment: "Doprecyzuj złożoność pamięciową.",
    },
    type: "exam",
    content:
      "W sali 2.04 rozwiążemy zadania z sortowania i analizy złożoności. Można korzystać z jednej kartki A4 z notatkami.",
    question: "Czy trzeba znać sortowanie przez scalanie?",
    answer: "Tak, przećwicz też rozpisanie kolejnych etapów scalania.",
  },
  {
    name: "Bazy danych",
    description: "Modelowanie relacji, język SQL i projektowanie schematów.",
    files: [["project-2", "Projekt nr 2"]],
    event: "Oddanie projektu nr 2",
    location: undefined,
    assessment: { title: "Projekt nr 1", grade: 5 },
    type: "assignment",
    content:
      "Do projektu dołączcie diagram relacji oraz skrypt SQL z przykładowymi danymi.",
    question: "Czy można oddać projekt w parach?",
    answer: "Tak, wpiszcie obie osoby na stronie tytułowej.",
  },
  {
    name: "Analiza matematyczna",
    description: "Granice, pochodne i rachunek całkowy.",
    files: [["integrals", "Całki"]],
    event: "Wykład o całkowaniu przez części",
    location: "Aula B",
    assessment: { title: "Kolokwium nr 1", grade: 4 },
    type: "lecture",
    content:
      "Spotykamy się w auli B. Przed zajęciami powtórzcie wzory na pochodne iloczynu.",
    question: "Jak przygotować się do wykładu o całkach?",
    answer: "Zacznij od trzech pierwszych przykładów z materiałów do wykładu.",
  },
] as const;

// npx convex run seed:populate
// Optional dev-only Better Auth hashes enable logins for Anna and Ola.
export const populate = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const adapter = components.betterAuth.adapter;
    const people = [
      "Anna Mazur",
      "Michał Lis",
      "Adam Nowak",
      "Ola Bąk",
      "Jan Kot",
      "Ewa Wrona",
      "Piotr Maj",
    ];
    const teachers: string[] = [];
    const students: string[] = [];

    let existingUsers = 0;
    let addedLogins = 0;
    for (const [i, name] of people.entries()) {
      const email = `portal-demo-${i}@example.invalid`;
      const existing = await ctx.runQuery(adapter.findOne, {
        model: "user",
        where: [{ field: "email", value: email }],
      });
      if (existing && existing.name !== name) {
        throw new Error("Adres demonstracyjny jest już zajęty.");
      }
      const user = existing ?? await ctx.runMutation(adapter.create, {
        input: {
          model: "user",
          data: {
            name,
            email,
            emailVerified: false,
            createdAt: now,
            updatedAt: now,
          },
        },
      });
      const teacher = i < courses.length;
      (teacher ? teachers : students).push(user._id);
      const passwordHash =
        i === 0 ? process.env.DEMO_TEACHER_PASSWORD_HASH :
        i === courses.length ? process.env.DEMO_STUDENT_PASSWORD_HASH : undefined;
      if (passwordHash) {
        const account = await ctx.runQuery(adapter.findOne, {
          model: "account",
          where: [
            { field: "userId", value: user._id },
            { field: "providerId", value: "credential" },
          ],
        });
        if (!account) {
          await ctx.runMutation(adapter.create, {
            input: {
              model: "account",
              data: {
                userId: user._id,
                accountId: user._id,
                providerId: "credential",
                password: passwordHash,
                createdAt: now,
                updatedAt: now,
              },
            },
          });
          addedLogins++;
        }
      }
      if (existing) {
        existingUsers++;
        continue;
      }
      await ctx.db.insert("userProfiles", {
        userId: user._id,
        role: teacher ? "teacher" : "student",
        dateOfBirth: Date.UTC(teacher ? 1978 + i : 2000 + i, i, 12),
        faculty: "Wydział Matematyki i Informatyki",
      });
    }

    if (existingUsers === people.length) {
      return `Dane przykładowe już istnieją. Dodano logowania: ${addedLogins}.`;
    }
    if (existingUsers > 0) {
      throw new Error("Niepełny zestaw kont demonstracyjnych. Przerwano zapis.");
    }

    const day = 86400000;
    const today = Math.floor(now / day) * day;
    for (const [i, course] of courses.entries()) {
      const teacherId = teachers[i];
      const courseId = await ctx.db.insert("courses", {
        teacherId,
        groupId: "demo-group-2",
        name: course.name,
        description: course.description,
        startDate: today - 60 * day,
        endDate: today + 60 * day,
        updatedAt: now,
      });
      for (const [file, title] of course.files) {
        const resourceId = await ctx.db.insert("courseResources", {
          courseId,
          uploadedBy: teacherId,
          title,
          description: course.name,
          fileUrl: `/materials/${file}.pdf`,
        });
        if (file === course.files[0][0]) {
          await ctx.db.insert("favoriteResources", {
            resourceId,
            userId: students[i],
          });
        }
      }
      await ctx.db.insert("courseAnnouncements", {
        courseId,
        createdBy: teacherId,
        title: course.event,
        content: course.content,
      });
      const startDate = today + (i + 1) * day + 9 * 3600000;
      const eventId = await ctx.db.insert("calendarEvents", {
        courseId,
        visibility: "course",
        location: course.location,
        reminderMinutes: 30,
        createdBy: teacherId,
        title: course.event,
        description: course.content,
        startDate,
        endDate: course.type === "assignment" ? undefined : startDate + 90 * 60000,
        type: course.type,
        status: false,
      });
      await ctx.db.insert("eventParticipants", { eventId, userId: teacherId });
      if (course.type === "exam") {
        const userId = students[i];
        const privateEventId = await ctx.db.insert("calendarEvents", {
          courseId,
          createdBy: userId,
          visibility: "private",
          title: "Powtórzyć sortowanie przed kolokwium",
          startDate: startDate - 12 * 3600000,
          type: "other",
          reminderMinutes: 15,
          status: false,
        });
        await ctx.db.insert("eventParticipants", { eventId: privateEventId, userId });
      }
      await ctx.db.insert("grades", {
        courseId,
        teacherId,
        studentId: students[i],
        ...course.assessment,
        updatedAt: now,
      });
      for (const userId of students) {
        await ctx.db.insert("courseParticipants", { courseId, userId });
        await ctx.db.insert("eventParticipants", { eventId, userId });
        await ctx.db.insert("notifications", {
          userId,
          type: "new_material",
          content: `${course.name} – ${course.files[0][1]}`,
          isRead: i === 0,
        });
      }
      const parentPostId = await ctx.db.insert("forumPosts", {
        userId: students[i],
        title: course.question,
        content: `Przygotowuję się do wydarzenia „${course.event}”. ${course.question}`,
        tags: [course.name],
        updatedAt: now,
      });
      await ctx.db.insert("forumPosts", {
        userId: students[3],
        parentPostId,
        title: `Re: ${course.question}`,
        content: course.answer,
        tags: [course.name],
        updatedAt: now,
      });
      await ctx.db.insert("notifications", {
        userId: students[i],
        type: "forum_reply",
        content: `Nowa odpowiedź w wątku „${course.question}”`,
        isRead: false,
      });
      const conversationId = await ctx.db.insert("conversations", {});
      const pair = [students[3], students[i]];
      for (const userId of pair)
        await ctx.db.insert("conversationMembers", { conversationId, userId });
      const messages = [
        `Masz chwilę na wspólną naukę? Chodzi o przedmiot „${course.name}”.`,
        "Jasne, o 16 w bibliotece?",
        "Pasuje, zarezerwuję stolik.",
      ];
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
        isRead: false,
      });
    }
    return "Dodano dane przykładowe.";
  },
});
