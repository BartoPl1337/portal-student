import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { query } from "./_generated/server";
import {
  getUserNames,
  getUserParticipations,
  requireParticipant,
} from "./helpers/courses";

export const getCourses = query({
  args: {},
  handler: async (ctx) => {
    const participants = await getUserParticipations(ctx);

    const found = await Promise.all(
      participants.map((p) => ctx.db.get("courses", p.courseId)),
    );
    // Zabezpiecznie jak kurs zostanie usuniety a uzytkownik z niego nie
    const courses = found.filter((course) => course !== null);
    const names = await getUserNames(
      ctx,
      courses.map((course) => course.teacherId),
    );
    return courses.map((course) => ({
      ...course,
      teacherName: names.get(course.teacherId) ?? "Nieznany prowadzący",
    }));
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

export const getLatestUpdates = query({
  args: {},
  handler: async (ctx) => {
    const participants = await getUserParticipations(ctx);
    const courseIds = [...new Set(participants.map((p) => p.courseId))];
    const updates = await Promise.all(
      courseIds.map(async (courseId) => {
        const course = await ctx.db.get("courses", courseId);
        if (!course) return [];
        const [materials, announcements] = await Promise.all([
          ctx.db
            .query("courseResources")
            .withIndex("by_courseId", (q) => q.eq("courseId", courseId))
            .order("desc")
            .take(5),
          ctx.db
            .query("courseAnnouncements")
            .withIndex("by_courseId", (q) => q.eq("courseId", courseId))
            .order("desc")
            .take(5),
        ]);
        return [
          ...materials,
          ...announcements.map((item) => ({ ...item, fileUrl: null })),
        ].map(({ _id, _creationTime, title, fileUrl }) => ({
          _id,
          _creationTime,
          title,
          fileUrl,
          courseId,
          courseName: course.name,
        }));
      }),
    );
    return updates
      .flat()
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 5);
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
