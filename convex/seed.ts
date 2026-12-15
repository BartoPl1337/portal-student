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
    type: "lecture",
    content:
      "Spotykamy się w auli B. Przed zajęciami powtórzcie wzory na pochodne iloczynu.",
    question: "Jak przygotować się do wykładu o całkach?",
    answer: "Zacznij od trzech pierwszych przykładów z materiałów do wykładu.",
  },
] as const;

// npx convex run seed:populate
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

    // All inserts belong to one transaction. Reserve these addresses for fixtures.
    for (const [i, name] of people.entries()) {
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
      await ctx.db.insert("userProfiles", {
        userId: user._id,
        role: teacher ? "teacher" : "student",
        dateOfBirth: Date.UTC(teacher ? 1978 + i : 2000 + i, i, 12),
        faculty: "Wydział Matematyki i Informatyki",
      });
    }

    const day = 86400000;
    const today = Math.floor(now / day) * day;
    for (const [i, course] of courses.entries()) {
      const teacherId = teachers[i];
      const courseId = await ctx.db.insert("courses", {
        teacherId,
        name: course.name,
        description: course.description,
        startDate: today - 60 * day,
        endDate: today + 60 * day,
        updatedAt: now,
      });
      for (const [file, title] of course.files) {
        await ctx.db.insert("courseResources", {
          courseId,
          uploadedBy: teacherId,
          title,
          description: course.name,
          fileUrl: `/materials/${file}.pdf`,
        });
      }
      await ctx.db.insert("courseAnnouncements", {
        courseId,
        createdBy: teacherId,
        title: course.event,
        content: course.content,
      });
      const startDate = today + (i + 1) * day + 9 * 3600000;
      const eventId = await ctx.db.insert("calendarEvents", {
        createdBy: teacherId,
        title: course.event,
        description: course.content,
        startDate,
        endDate: startDate + 90 * 60000,
        type: course.type,
        status: false,
      });
      await ctx.db.insert("eventParticipants", { eventId, userId: teacherId });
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
        userId: teacherId,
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
