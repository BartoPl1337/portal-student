import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { authComponent } from "./auth";
import { getCurrentUser } from "./helpers/auth";
import {
  getUserNames,
  getUserParticipations,
  isParticipant,
  requireParticipant,
} from "./helpers/courses";

export const getCourses = query({
  args: {},
  handler: async (ctx) => {
    const participants = await getUserParticipations(ctx);

    const courses = await Promise.all(
      participants.map(async (p) => {
        const course = await ctx.db.get("courses", p.courseId);

        if (!course) return null;

        const teacher = await authComponent.getAnyUserById(
          ctx,
          course.teacherId,
        );
        return {
          ...course,
          teacherName: teacher?.name ?? "Nieznany prowadzący",
        };
      }),
    );

    // Zabezpiecznie jak kurs zostanie usuniety a uzytkownik z niego nie
    return courses.filter((course) => course != null);
  },
});

export const getCourseMaterials = query({
  args: {
    courseId: v.id("courses"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { courseId, paginationOpts }) => {
    await requireParticipant(ctx, courseId);
    const result = await ctx.db
      .query("courseResources")
      .withIndex("by_courseId", (q) => q.eq("courseId", courseId))
      .order("desc")
      .paginate(paginationOpts);
    const names = await getUserNames(
      ctx,
      result.page.map((material) => material.uploadedBy),
    );
    return {
      ...result,
      page: result.page.map((material) => ({
        ...material,
        uploadedByName: names.get(material.uploadedBy),
      })),
    };
  },
});

// Favorites are stored in the browser, so unknown ids are skipped.
export const getMaterialsByIds = query({
  args: { ids: v.array(v.string()) },
  handler: async (ctx, { ids }) => {
    if (ids.length > 200)
      throw new ConvexError("Zbyt wiele ulubionych materiałów.");
    const { user } = await getCurrentUser(ctx);
    const resourceIds = ids.flatMap(
      (id) => ctx.db.normalizeId("courseResources", id) ?? [],
    );
    const found = await Promise.all(
      [...new Set(resourceIds)].map((id) => ctx.db.get("courseResources", id)),
    );
    const materials = found.filter((material) => material !== null);
    const courseIds = [...new Set(materials.map(({ courseId }) => courseId))];
    const access = new Map(
      await Promise.all(
        courseIds.map(
          async (id) => [id, await isParticipant(ctx, id, user._id)] as const,
        ),
      ),
    );
    const visible = materials.filter(({ courseId }) => access.get(courseId));
    const names = await getUserNames(
      ctx,
      visible.map((material) => material.uploadedBy),
    );
    return visible.map((material) => ({
      ...material,
      uploadedByName: names.get(material.uploadedBy),
    }));
  },
});

export const getCourseAnnouncements = query({
  args: { courseId: v.id("courses") },
  handler: async (ctx, { courseId }) => {
    await requireParticipant(ctx, courseId);
    const announcements = await ctx.db
      .query("courseAnnouncements")
      .withIndex("by_courseId", (q) => q.eq("courseId", courseId))
      .order("desc")
      .take(50);
    const names = await getUserNames(
      ctx,
      announcements.map((announcement) => announcement.createdBy),
    );
    return announcements.map((announcement) => ({
      ...announcement,
      authorName: names.get(announcement.createdBy),
    }));
  },
});

export const getMyGrades = query({
  args: { courseId: v.id("courses") },
  handler: async (ctx, { courseId }) => {
    const user = await requireParticipant(ctx, courseId);
    return ctx.db
      .query("grades")
      .withIndex("by_courseId_and_studentId", (q) =>
        q.eq("courseId", courseId).eq("studentId", user._id),
      )
      .order("desc")
      .take(100);
  },
});
