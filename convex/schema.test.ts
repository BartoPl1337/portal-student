import { describe, expect, it } from "vitest";
import { createTestConvex } from "./test.setup";

describe("convex/schema.ts – tabele, indeksy i walidacja", () => {
  it("obsługuje zapis i zapytania po kluczowych indeksach relacyjnych", async () => {
    const t = createTestConvex();
    const now = Date.now();

    const result = await t.run(async (ctx) => {
      await ctx.db.insert("userProfiles", {
        userId: "u-teacher",
        role: "teacher",
        dateOfBirth: Date.UTC(1985, 2, 10),
        faculty: "WMI",
        group: "Kadra",
      });
      await ctx.db.insert("userProfiles", {
        userId: "u-student",
        role: "student",
        dateOfBirth: Date.UTC(2003, 5, 20),
        faculty: "WMI",
        group: "Grupa 2",
        studyYear: 3,
      });

      const courseId = await ctx.db.insert("courses", {
        teacherId: "u-teacher",
        name: "Bazy danych",
        shortName: "Bazy danych",
        description: "SQL i indeksy",
        tone: "#42b9a2",
        icon: "database",
        group: "Grupa 2",
        startDate: now - 1000,
        endDate: now + 86_400_000,
        updatedAt: now,
      });

      await ctx.db.insert("courseParticipants", {
        courseId,
        userId: "u-student",
      });

      const resourceId = await ctx.db.insert("courseResources", {
        courseId,
        uploadedBy: "u-teacher",
        title: "Wykład 1.pdf",
        description: "Wprowadzenie",
        fileUrl: "/materials/project-2.pdf",
      });

      await ctx.db.insert("favoriteResources", {
        userId: "u-student",
        resourceId,
      });

      // Ogłoszenie ogólnouczelniane (courseId = undefined) oraz kursowe
      const globalAnnId = await ctx.db.insert("courseAnnouncements", {
        createdBy: "u-admin",
        authorLabel: "Dziekanat",
        title: "Godziny pracy dziekanatu",
        content: "10:00–14:00",
      });
      const courseAnnId = await ctx.db.insert("courseAnnouncements", {
        courseId,
        createdBy: "u-teacher",
        title: "Termin projektu",
        content: "Piątek 23:59",
      });

      await ctx.db.insert("announcementReads", {
        userId: "u-student",
        announcementId: courseAnnId,
        readAt: now,
      });

      await ctx.db.insert("grades", {
        courseId,
        studentId: "u-student",
        gradedBy: "u-teacher",
        title: "Projekt 1",
        value: "5,0",
        updatedAt: now,
      });

      await ctx.db.insert("notifications", {
        userId: "u-student",
        type: "new_material",
        content: "Nowy plik",
        isRead: false,
      });
      await ctx.db.insert("notifications", {
        userId: "u-student",
        type: "new_grade",
        content: "Nowa ocena",
        isRead: true,
      });

      await ctx.db.insert("calendarEvents", {
        createdBy: "u-student",
        title: "Nauka",
        description: "Własne",
        startDate: now + 3_600_000,
        endDate: now + 7_200_000,
        type: "other",
      });

      await ctx.db.insert("userTasks", {
        userId: "u-student",
        courseId,
        title: "Oddać projekt",
        dueDate: now + 86_400_000,
        isCompleted: false,
        isUrgent: true,
      });

      const parentPostId = await ctx.db.insert("forumPosts", {
        userId: "u-student",
        courseId,
        title: "Pytanie o indeksy",
        content: "Kiedy dodać indeks złożony?",
        tags: ["Bazy danych"],
        replyCount: 1,
        updatedAt: now,
      });
      await ctx.db.insert("forumPosts", {
        userId: "u-teacher",
        courseId,
        parentPostId,
        title: "Re: Pytanie o indeksy",
        content: "Gdy filtrujesz po dwóch polach naraz.",
        tags: ["Bazy danych"],
        replyCount: 0,
        updatedAt: now,
      });

      const conv1 = await ctx.db.insert("conversations", {
        lastMessageAt: now - 10_000,
        lastMessagePreview: "Starsza",
      });
      const conv2 = await ctx.db.insert("conversations", {
        lastMessageAt: now,
        lastMessagePreview: "Nowsza",
      });
      await ctx.db.insert("conversationMembers", {
        conversationId: conv2,
        userId: "u-student",
        lastReadAt: 0,
      });
      await ctx.db.insert("messages", {
        conversationId: conv2,
        userId: "u-student",
        content: "Cześć!",
      });

      // Sprawdzenie odczytów przez zadeklarowane indeksy
      const profile = await ctx.db
        .query("userProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", "u-student"))
        .unique();
      const enrollment = await ctx.db
        .query("courseParticipants")
        .withIndex("by_courseId_and_userId", (q) =>
          q.eq("courseId", courseId).eq("userId", "u-student"),
        )
        .unique();
      const unreadNotifications = await ctx.db
        .query("notifications")
        .withIndex("by_userId_and_isRead", (q) =>
          q.eq("userId", "u-student").eq("isRead", false),
        )
        .take(10);
      const globalAnnouncements = await ctx.db
        .query("courseAnnouncements")
        .withIndex("by_courseId", (q) => q.eq("courseId", undefined))
        .take(10);
      const studentGrades = await ctx.db
        .query("grades")
        .withIndex("by_courseId_and_studentId", (q) =>
          q.eq("courseId", courseId).eq("studentId", "u-student"),
        )
        .take(10);
      const topThreads = await ctx.db
        .query("forumPosts")
        .withIndex("by_parentPostId", (q) => q.eq("parentPostId", undefined))
        .take(10);
      const replies = await ctx.db
        .query("forumPosts")
        .withIndex("by_parentPostId", (q) => q.eq("parentPostId", parentPostId))
        .take(10);
      const sortedConvs = await ctx.db
        .query("conversations")
        .withIndex("by_lastMessageAt")
        .order("desc")
        .take(10);
      const favorite = await ctx.db
        .query("favoriteResources")
        .withIndex("by_userId_and_resourceId", (q) =>
          q.eq("userId", "u-student").eq("resourceId", resourceId),
        )
        .unique();
      const readMarker = await ctx.db
        .query("announcementReads")
        .withIndex("by_userId_and_announcementId", (q) =>
          q.eq("userId", "u-student").eq("announcementId", courseAnnId),
        )
        .unique();
      const eventsInRange = await ctx.db
        .query("calendarEvents")
        .withIndex("by_createdBy_and_startDate", (q) =>
          q
            .eq("createdBy", "u-student")
            .gte("startDate", now)
            .lte("startDate", now + 10_000_000),
        )
        .take(10);

      return {
        profileRole: profile?.role,
        hasEnrollment: Boolean(enrollment),
        unreadCount: unreadNotifications.length,
        globalAnnId,
        globalCount: globalAnnouncements.length,
        gradesCount: studentGrades.length,
        topThreadsCount: topThreads.length,
        repliesCount: replies.length,
        newestConvId: sortedConvs[0]?._id,
        expectedConvId: conv2,
        olderConvId: conv1,
        hasFavorite: Boolean(favorite),
        hasReadMarker: Boolean(readMarker),
        eventsCount: eventsInRange.length,
      };
    });

    expect(result.profileRole).toBe("student");
    expect(result.hasEnrollment).toBe(true);
    expect(result.unreadCount).toBe(1);
    expect(result.globalCount).toBe(1);
    expect(result.gradesCount).toBe(1);
    expect(result.topThreadsCount).toBe(1);
    expect(result.repliesCount).toBe(1);
    expect(result.newestConvId).toBe(result.expectedConvId);
    expect(result.hasFavorite).toBe(true);
    expect(result.hasReadMarker).toBe(true);
    expect(result.eventsCount).toBe(1);
  });

  it("odrzuca dokumenty z niepoprawną rolą lub niepoprawnym typem wydarzenia", async () => {
    const t = createTestConvex();

    await expect(
      t.run(async (ctx) => {
        await ctx.db.insert("userProfiles", {
          userId: "bad-role-user",
          // @ts-expect-error celowy test walidacji schematu w runtime
          role: "dean",
          dateOfBirth: 0,
          faculty: "WMI",
        });
      }),
    ).rejects.toThrow();

    await expect(
      t.run(async (ctx) => {
        await ctx.db.insert("calendarEvents", {
          createdBy: "u1",
          title: "Zły typ",
          description: "Opis",
          startDate: 1000,
          endDate: 2000,
          // @ts-expect-error celowy test walidacji unii literałów
          type: "holiday",
        });
      }),
    ).rejects.toThrow();
  });
});
