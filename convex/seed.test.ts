import { describe, expect, it } from "vitest";
import { components, internal } from "./_generated/api";
import { createTestConvex } from "./test.setup";

describe("convex/seed.ts", () => {
  it("zasila bazę kompletnymi danymi demo i jest idempotentny przy ponownym uruchomieniu", async () => {
    const t = createTestConvex();

    const first = await t.mutation(internal.seed.populate, {});
    expect(first).toBe("Dodano dane przykładowe.");

    const counts = await t.run(async (ctx) => {
      const profiles = await ctx.db.query("userProfiles").take(50);
      const courses = await ctx.db.query("courses").take(50);
      const resources = await ctx.db.query("courseResources").take(50);
      const announcements = await ctx.db.query("courseAnnouncements").take(50);
      const events = await ctx.db.query("calendarEvents").take(50);
      const grades = await ctx.db.query("grades").take(50);
      const tasks = await ctx.db.query("userTasks").take(50);
      const posts = await ctx.db.query("forumPosts").take(50);
      const conversations = await ctx.db.query("conversations").take(50);
      const messages = await ctx.db.query("messages").take(50);
      const notifications = await ctx.db.query("notifications").take(50);

      return {
        profiles: profiles.length,
        admins: profiles.filter((p) => p.role === "admin").length,
        teachers: profiles.filter((p) => p.role === "teacher").length,
        students: profiles.filter((p) => p.role === "student").length,
        courses: courses.length,
        resources: resources.length,
        facultyAnnouncements: announcements.filter((a) => !a.courseId).length,
        courseAnnouncements: announcements.filter((a) => Boolean(a.courseId))
          .length,
        events: events.length,
        grades: grades.length,
        tasks: tasks.length,
        posts: posts.length,
        conversations: conversations.length,
        messages: messages.length,
        notifications: notifications.length,
      };
    });

    expect(counts.profiles).toBe(8);
    expect(counts.admins).toBe(1);
    expect(counts.teachers).toBe(3);
    expect(counts.students).toBe(4);
    expect(counts.courses).toBe(3);
    expect(counts.resources).toBe(6);
    expect(counts.facultyAnnouncements).toBe(3);
    expect(counts.courseAnnouncements).toBe(3);
    expect(counts.events).toBe(3);
    expect(counts.grades).toBe(12);
    expect(counts.tasks).toBe(12);
    expect(counts.posts).toBe(6);
    expect(counts.conversations).toBe(3);
    expect(counts.messages).toBe(9);
    expect(counts.notifications).toBeGreaterThanOrEqual(15);

    // Ponowne uruchomienie powinno zwrócić komunikat bez duplikowania rekordów
    const second = await t.mutation(internal.seed.populate, {});
    expect(second).toBe("Dane przykładowe już istnieją.");

    const coursesAfter = await t.run(async (ctx) =>
      ctx.db.query("courses").take(50),
    );
    expect(coursesAfter).toHaveLength(3);
  });

  it("rzuca błąd przy częściowej kolizji adresów demonstracyjnych", async () => {
    const t = createTestConvex();
    const now = Date.now();
    await t.mutation(components.betterAuth.adapter.create, {
      input: {
        model: "user",
        data: {
          name: "Konflikt",
          email: "portal-demo-1@example.invalid",
          emailVerified: false,
          createdAt: now,
          updatedAt: now,
        },
      },
    });

    await expect(t.mutation(internal.seed.populate, {})).rejects.toThrow(
      "Adres demonstracyjny jest już zajęty.",
    );
  });

  it("attachUserByEmail zapisuje istniejącego użytkownika tylko do kursów demo bez duplikatów", async () => {
    const t = createTestConvex();
    await t.mutation(internal.seed.populate, {});

    const now = Date.now();
    const customUser = (await t.mutation(components.betterAuth.adapter.create, {
      input: {
        model: "user",
        data: {
          name: "Nowy Student",
          email: "nowy@student.pl",
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        },
      },
    })) as { _id: string };

    await t.run(async (ctx) =>
      ctx.db.insert("courses", {
        teacherId: "teacher",
        name: "Kurs prywatny",
        description: "Spoza demo",
        startDate: now,
        endDate: now + 1000,
        updatedAt: now,
      }),
    );
    const msg = await t.mutation(internal.seed.attachUserByEmail, {
      email: "nowy@student.pl",
    });
    expect(msg).toContain("3");

    // Drugie wywołanie nie tworzy duplikatów
    await t.mutation(internal.seed.attachUserByEmail, {
      email: "nowy@student.pl",
    });

    const enrollments = await t.run(async (ctx) =>
      ctx.db
        .query("courseParticipants")
        .withIndex("by_userId", (q) => q.eq("userId", String(customUser._id)))
        .take(20),
    );
    expect(enrollments).toHaveLength(3);
  });
});
