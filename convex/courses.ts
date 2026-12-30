import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import { getCurrentUser } from "./helpers/auth";
import {
  getUserCourses,
  getUserNames,
  isParticipant,
  materialWithUploader,
  requireParticipant,
  withUploaderNames,
} from "./helpers/courses";
import schema from "./schema";

const course = schema.doc("courses").extend({ teacherName: v.string() });

async function loadCourses(ctx: QueryCtx) {
  const { user } = await getCurrentUser(ctx);
  const { courses, truncated } = await getUserCourses(ctx, user._id);
  const names = await getUserNames(
    ctx,
    courses.map((item) => item.teacherId),
  );
  return {
    courses: courses.map((item) => ({
      ...item,
      teacherName: names.get(item.teacherId) ?? "Nieznany prowadzący",
    })),
    truncated,
  };
}

export const getCourseList = query({
  args: {},
  returns: v.object({ courses: v.array(course), truncated: v.boolean() }),
  handler: loadCourses,
});

// Keep the array contracts for tabs opened before the paginated rooms rollout.
export const getCourses = query({
  args: {},
  returns: v.array(course),
  handler: async (ctx) => (await loadCourses(ctx)).courses,
});

export const getMaterials = query({
  args: {},
  returns: v.array(materialWithUploader),
  handler: async (ctx) => {
    const { user } = await getCurrentUser(ctx);
    const { courses } = await getUserCourses(ctx, user._id);
    const groups = await Promise.all(
      courses.slice(0, 100).map(({ _id }) =>
        ctx.db
          .query("courseResources")
          .withIndex("by_courseId", (q) => q.eq("courseId", _id))
          .take(100),
      ),
    );
    return withUploaderNames(ctx, groups.flat().slice(0, 8192));
  },
});

export const getMaterial = query({
  args: { courseId: v.id("courses"), resourceId: v.string() },
  returns: v.union(materialWithUploader, v.null()),
  handler: async (ctx, { courseId, resourceId }) => {
    const { user } = await getCurrentUser(ctx);
    const id = ctx.db.normalizeId("courseResources", resourceId);
    if (!id || !(await isParticipant(ctx, courseId, user._id))) return null;
    const file = await ctx.db.get("courseResources", id);
    if (file?.courseId !== courseId) return null;
    const [result] = await withUploaderNames(ctx, [file]);
    return result;
  },
});

export const getCourseMaterials = query({
  args: {
    courseId: v.id("courses"),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(materialWithUploader),
  handler: async (ctx, { courseId, paginationOpts }) => {
    await requireParticipant(ctx, courseId);
    const result = await ctx.db
      .query("courseResources")
      .withIndex("by_courseId", (q) => q.eq("courseId", courseId))
      .order("desc")
      .paginate(paginationOpts);
    return {
      ...result,
      page: await withUploaderNames(ctx, result.page),
    };
  },
});

export const getLatestUpdates = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.union(v.id("courseResources"), v.id("courseAnnouncements")),
      _creationTime: v.number(),
      title: v.string(),
      fileUrl: v.union(v.string(), v.null()),
      courseId: v.id("courses"),
      courseName: v.string(),
    }),
  ),
  handler: async (ctx) => {
    const { user } = await getCurrentUser(ctx);
    const { courses } = await getUserCourses(ctx, user._id);
    const updates = await Promise.all(
      courses.map(async ({ _id: courseId, name }) => {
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
          courseName: name,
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
  returns: v.array(
    schema
      .doc("courseAnnouncements")
      .pick("_id", "_creationTime", "title", "content")
      .extend({ authorName: v.string() }),
  ),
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
    return announcements.map(
      ({ _id, _creationTime, title, content, createdBy }) => ({
        _id,
        _creationTime,
        title,
        content,
        authorName: names.get(createdBy) ?? "Nieznany prowadzący",
      }),
    );
  },
});

export const getMyGrades = query({
  args: { courseId: v.id("courses") },
  returns: v.array(
    schema.doc("grades").pick("_id", "title", "grade", "comment"),
  ),
  handler: async (ctx, { courseId }) => {
    const user = await requireParticipant(ctx, courseId);
    const grades = await ctx.db
      .query("grades")
      .withIndex("by_courseId_and_studentId", (q) =>
        q.eq("courseId", courseId).eq("studentId", user._id),
      )
      .order("desc")
      .take(100);
    return grades.map(({ _id, title, grade, comment }) => ({
      _id,
      title,
      grade,
      comment,
    }));
  },
});
