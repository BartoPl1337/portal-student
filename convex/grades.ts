import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireCourseManager, requireCourseMember } from "./lib/auth";

const gradeItemValidator = v.object({
  _id: v.id("grades"),
  title: v.string(),
  value: v.string(),
  comment: v.union(v.string(), v.null()),
  updatedAt: v.number(),
});

export const listMyGradesForCourse = query({
  args: {
    courseId: v.id("courses"),
  },
  returns: v.array(gradeItemValidator),
  handler: async (ctx, args) => {
    const { user } = await requireCourseMember(ctx, args.courseId);
    const grades = await ctx.db
      .query("grades")
      .withIndex("by_courseId_and_studentId", (q) =>
        q.eq("courseId", args.courseId).eq("studentId", user._id),
      )
      .order("desc")
      .take(200);

    return grades.map((grade) => ({
      _id: grade._id,
      title: grade.title,
      value: grade.value,
      comment: grade.comment ?? null,
      updatedAt: grade.updatedAt,
    }));
  },
});

export const upsertGrade = mutation({
  args: {
    courseId: v.id("courses"),
    studentId: v.string(),
    title: v.string(),
    value: v.string(),
    comment: v.optional(v.string()),
  },
  returns: v.id("grades"),
  handler: async (ctx, args) => {
    const { user, course } = await requireCourseManager(ctx, args.courseId);
    const title = args.title.trim();
    const value = args.value.trim();
    if (!title || title.length > 100) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Nazwa oceny musi mieć od 1 do 100 znaków.",
      });
    }
    if (!value || value.length > 20) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Wartość oceny jest wymagana.",
      });
    }

    const enrollment = await ctx.db
      .query("courseParticipants")
      .withIndex("by_courseId_and_userId", (q) =>
        q.eq("courseId", args.courseId).eq("userId", args.studentId),
      )
      .first();
    if (!enrollment) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Ten student nie jest zapisany na wybrany przedmiot.",
      });
    }

    const existing = await ctx.db
      .query("grades")
      .withIndex("by_courseId_and_studentId_and_title", (q) =>
        q
          .eq("courseId", args.courseId)
          .eq("studentId", args.studentId)
          .eq("title", title),
      )
      .first();
    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        value,
        comment: args.comment?.trim() || undefined,
        gradedBy: user._id,
        updatedAt: now,
      });
      return existing._id;
    }

    const gradeId = await ctx.db.insert("grades", {
      courseId: args.courseId,
      studentId: args.studentId,
      gradedBy: user._id,
      title,
      value,
      comment: args.comment?.trim() || undefined,
      updatedAt: now,
    });

    await ctx.db.insert("notifications", {
      userId: args.studentId,
      type: "new_grade",
      content: `${course.shortName ?? course.name} · ${title}: ${value}`,
      href: `/courses?room=${course._id}`,
      isRead: false,
    });

    return gradeId;
  },
});
