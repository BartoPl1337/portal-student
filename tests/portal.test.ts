/// <reference types="vite/client" />
import betterAuth from "@convex-dev/better-auth/test";
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, components } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { MutationCtx } from "@/convex/_generated/server";
import schema from "@/convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");

async function setup() {
  const t = convexTest(schema, modules);
  betterAuth.register(t);
  const identity = await t.run(async (ctx) => {
    const now = Date.now();
    const dates = { createdAt: now, updatedAt: now };
    const create = components.betterAuth.adapter.create;
    const user = await ctx.runMutation(create, {
      input: {
        model: "user",
        data: {
          name: "Ola",
          email: "ola@example.invalid",
          emailVerified: false,
          ...dates,
        },
      },
    });
    const session = await ctx.runMutation(create, {
      input: {
        model: "session",
        data: {
          userId: user._id,
          token: "test",
          expiresAt: now + 60000,
          ...dates,
        },
      },
    });
    await ctx.db.insert("userProfiles", {
      userId: user._id,
      role: "student",
      dateOfBirth: 0,
      faculty: "Informatyka",
    });
    return { subject: user._id, sessionId: session._id };
  });
  return { t, student: t.withIdentity(identity), userId: identity.subject };
}

const range = { from: 0, to: 86400000 };
const event = {
  type: "other",
  status: false,
  title: "Test",
  startDate: 1,
  visibility: "private",
} as const;

async function enroll(ctx: MutationCtx, userId: string) {
  const courseId = await ctx.db.insert("courses", {
    name: "Algorytmy",
    groupId: "A",
    teacherId: userId,
    startDate: 0,
    endDate: 1,
    updatedAt: 0,
  });
  const enrollment = await ctx.db.insert("courseParticipants", {
    userId,
    courseId,
  });
  return { courseId, enrollment };
}

function addFile(
  ctx: MutationCtx,
  courseId: Id<"courses">,
  uploadedBy: string,
  title = "Skrypt",
) {
  return ctx.db.insert("courseResources", {
    courseId,
    uploadedBy,
    title,
    fileUrl: "/materials/merge.pdf",
  });
}

test("older clients receive an array and a search hit beyond the range limit is readable", async () => {
  const { t, student, userId } = await setup();
  const id = await t.run(async (ctx) => {
    for (let i = 0; i < 100; i++) {
      await ctx.db.insert("calendarEvents", {
        ...event,
        createdBy: userId,
        startDate: i,
      });
    }
    return ctx.db.insert("calendarEvents", {
      ...event,
      createdBy: userId,
      startDate: 100,
      title: "Trening",
    });
  });
  const result = await student.query(api.calendar.getCalendarRange, range);
  expect(result.truncated).toBe(true);
  expect(result.events).toHaveLength(100);
  expect(await student.query(api.calendar.getCalendar, range)).toEqual(
    result.events,
  );
  const found = await student.query(api.search.searchPortal, {
    term: "Trening",
  });
  expect(found.events).toMatchObject([{ _id: id }]);
  expect(await student.query(api.calendar.getEvent, { id })).toMatchObject({
    title: "Trening",
  });
});

test("a material can be opened beyond the first two pages, only in its own room", async () => {
  const { t, student, userId } = await setup();
  const { courseId, other, resourceId } = await t.run(async (ctx) => {
    const { courseId } = await enroll(ctx, userId);
    const { courseId: other } = await enroll(ctx, userId);
    const resourceId = await addFile(ctx, courseId, userId, "Sortowanie");
    for (let i = 0; i < 104; i++) await addFile(ctx, courseId, userId);
    return { courseId, other, resourceId };
  });
  const { page } = await student.query(api.courses.getCourseMaterials, {
    courseId,
    paginationOpts: { cursor: null, numItems: 50 },
  });
  expect(page).toHaveLength(50);
  expect(page.map((file) => file._id)).not.toContain(resourceId);
  expect(await student.query(api.courses.getMaterials)).toHaveLength(100);
  const found = await student.query(api.search.searchPortal, {
    term: "Sortowanie",
  });
  expect(found.materials).toMatchObject([{ _id: resourceId, courseId }]);
  expect(
    await student.query(api.courses.getMaterial, { courseId, resourceId }),
  ).toMatchObject({
    title: "Sortowanie",
    uploadedByName: "Ola",
  });
  expect(
    await student.query(api.courses.getMaterial, {
      courseId: other,
      resourceId,
    }),
  ).toBeNull();
  expect(
    await student.query(api.courses.getMaterial, {
      courseId,
      resourceId: "invalid",
    }),
  ).toBeNull();
});

test.each(["enrollment", "course"])(
  "previews respect privacy after removal of the %s",
  async (removed) => {
    const { t, student, userId } = await setup();
    const { courseId, enrollment, resourceId, shared, personal } = await t.run(
      async (ctx) => {
        const { courseId, enrollment } = await enroll(ctx, userId);
        const resourceId = await addFile(ctx, courseId, userId);
        const shared = await ctx.db.insert("calendarEvents", {
          ...event,
          courseId,
          createdBy: "other",
          visibility: "course",
        });
        const personal = await ctx.db.insert("calendarEvents", {
          ...event,
          createdBy: "other",
        });
        return { courseId, enrollment, resourceId, shared, personal };
      },
    );
    await expect(
      t.query(api.calendar.getEvent, { id: shared }),
    ).rejects.toThrow("Unauthenticated");
    await expect(
      t.query(api.courses.getMaterial, { courseId, resourceId }),
    ).rejects.toThrow("Unauthenticated");
    expect(
      await student.query(api.calendar.getEvent, { id: personal }),
    ).toBeNull();
    expect(
      await student.query(api.calendar.getEvent, { id: shared }),
    ).toMatchObject({ courseId });
    await t.run((ctx) =>
      removed === "course"
        ? ctx.db.delete("courses", courseId)
        : ctx.db.delete("courseParticipants", enrollment),
    );
    expect(
      await student.query(api.calendar.getEvent, { id: shared }),
    ).toBeNull();
    expect(
      await student.query(api.courses.getMaterial, { courseId, resourceId }),
    ).toBeNull();
    expect(
      (await student.query(api.calendar.getCalendarRange, range)).events,
    ).toEqual([]);
    expect(
      (await student.query(api.search.searchPortal, { term: "Test" })).events,
    ).toEqual([]);
    await expect(
      student.mutation(api.favorites.setFavorite, {
        resourceId,
        favorite: true,
      }),
    ).rejects.toThrow("Brak dostępu");
  },
);

test("a legacy account without a profile gets the error handled by the portal", async () => {
  const { t, student } = await setup();
  await t.run(async (ctx) => {
    const profile = await ctx.db.query("userProfiles").unique();
    await ctx.db.delete("userProfiles", profile!._id);
  });
  await expect(student.query(api.courses.getCourseList)).rejects.toThrow(
    "Nie znaleziono profilu",
  );
});

test("rooms, search and calendar include later courses and disclose a partial result", async () => {
  const { t, student, userId } = await setup();
  const courseId = await t.run(async (ctx) => {
    for (let i = 0; i < 100; i++) await enroll(ctx, userId);
    const { courseId } = await enroll(ctx, userId);
    await ctx.db.insert("calendarEvents", {
      ...event,
      courseId,
      title: "Egzamin",
      createdBy: userId,
      visibility: "course",
    });
    return courseId;
  });
  expect(await student.query(api.courses.getCourses)).toHaveLength(101);
  expect(
    await student.query(api.calendar.getCalendarRange, range),
  ).toMatchObject({
    events: [{ courseId }],
    truncated: false,
    coursesTruncated: false,
  });
  expect(
    await student.query(api.search.searchPortal, { term: "Egzamin" }),
  ).toMatchObject({
    events: [{ title: "Egzamin" }],
    coursesTruncated: false,
  });
  await t.run(async (ctx) => {
    for (let i = 0; i < 100; i++) await enroll(ctx, userId);
  });
  expect((await student.query(api.courses.getCourseList)).truncated).toBe(true);
  expect(
    await student.query(api.calendar.getCalendarRange, range),
  ).toMatchObject({
    truncated: true,
    coursesTruncated: true,
  });
  expect(
    (await student.query(api.search.searchPortal, { term: "Egzamin" }))
      .coursesTruncated,
  ).toBe(true);
});

test("room updates require enrollment and grades are scoped to one student", async () => {
  const { t, student, userId } = await setup();
  const { courseId, enrollment } = await t.run(async (ctx) => {
    const room = await enroll(ctx, userId);
    const { courseId } = room;
    await ctx.db.insert("courseAnnouncements", {
      courseId,
      title: "Termin",
      content: "Jutro",
      createdBy: userId,
    });
    for (const studentId of [userId, "another"]) {
      await ctx.db.insert("grades", {
        courseId,
        studentId,
        teacherId: userId,
        title: "Egzamin",
        grade: studentId === userId ? 4.5 : 3,
        updatedAt: 0,
      });
    }
    return room;
  });
  const grades = () => student.query(api.courses.getMyGrades, { courseId });
  const notices = () =>
    student.query(api.courses.getCourseAnnouncements, { courseId });
  expect(await grades()).toEqual([
    { _id: expect.any(String), grade: 4.5, title: "Egzamin" },
  ]);
  expect(await notices()).toMatchObject([{ authorName: "Ola" }]);
  expect(await student.query(api.courses.getLatestUpdates)).toMatchObject([
    { courseId, title: "Termin", fileUrl: null },
  ]);
  await t.run((ctx) => ctx.db.delete("courseParticipants", enrollment));
  await expect(grades()).rejects.toThrow("Brak dostępu");
  await expect(notices()).rejects.toThrow("Brak dostępu");
  expect(await student.query(api.courses.getLatestUpdates)).toEqual([]);
});

test("only stale favorites are reclaimed when the quota is reached", async () => {
  const { t, student, userId } = await setup();
  const { enrollment, kept, resourceId } = await t.run(async (ctx) => {
    const { courseId, enrollment } = await enroll(ctx, userId);
    const { courseId: retained } = await enroll(ctx, userId);
    for (let i = 0; i < 199; i++) {
      const resourceId = await addFile(ctx, courseId, userId);
      await ctx.db.insert("favoriteResources", { userId, resourceId });
    }
    const kept = await addFile(ctx, retained, userId);
    await ctx.db.insert("favoriteResources", { userId, resourceId: kept });
    const resourceId = await addFile(ctx, retained, userId);
    return { enrollment, kept, resourceId };
  });
  const add = () =>
    student.mutation(api.favorites.setFavorite, { resourceId, favorite: true });
  await expect(add()).rejects.toThrow("200 ulubionych");
  await t.run((ctx) => ctx.db.delete("courseParticipants", enrollment));
  expect(await student.query(api.favorites.getFavoriteMaterials)).toMatchObject(
    [{ _id: kept }],
  );
  await add();
  await add();
  expect(await student.query(api.favorites.getFavoriteIds)).toEqual([
    resourceId,
    kept,
  ]);
});
