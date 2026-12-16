import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getEffectiveRole,
  requireAuth,
  requireCourseMember,
  requireOwner,
} from "./lib/auth";

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    const tasks = await ctx.db
      .query("userTasks")
      .withIndex("by_userId_and_dueDate", (q) => q.eq("userId", user._id))
      .take(100);

    const courseIds = new Set(
      tasks.map((task) => task.courseId).filter((id) => id !== undefined),
    );
    const courses = await Promise.all(
      Array.from(courseIds).map((id) => ctx.db.get(id)),
    );
    const courseNames = new Map(
      courses
        .filter((course) => course !== null)
        .map((course) => [course._id, course.shortName ?? course.name]),
    );

    return tasks.map((task) => ({
      _id: task._id,
      title: task.title,
      courseId: task.courseId ?? null,
      courseLabel:
        task.courseLabel ??
        (task.courseId ? courseNames.get(task.courseId) : null) ??
        "Osobiste",
      dueDate: task.dueDate,
      isCompleted: task.isCompleted,
      isUrgent: task.isUrgent,
    }));
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    dueDate: v.number(),
    courseId: v.optional(v.id("courses")),
    courseLabel: v.optional(v.string()),
    isUrgent: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const title = args.title.trim();
    if (!title || title.length > 100) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Nazwa zadania musi mieć od 1 do 100 znaków.",
      });
    }

    let courseLabel = args.courseLabel?.trim() || undefined;
    if (args.courseId) {
      const { course } = await requireCourseMember(ctx, args.courseId);
      courseLabel = courseLabel ?? course.shortName ?? course.name;
    }

    return await ctx.db.insert("userTasks", {
      userId: user._id,
      courseId: args.courseId,
      courseLabel,
      title,
      dueDate: args.dueDate,
      isCompleted: false,
      isUrgent: args.isUrgent ?? false,
    });
  },
});

export const toggleCompleted = mutation({
  args: {
    taskId: v.id("userTasks"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
    const task = requireOwner(
      await ctx.db.get(args.taskId),
      user._id,
      "userId",
      role,
      false,
    );
    await ctx.db.patch(args.taskId, { isCompleted: !task.isCompleted });
    return !task.isCompleted;
  },
});

export const remove = mutation({
  args: {
    taskId: v.id("userTasks"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
    requireOwner(await ctx.db.get(args.taskId), user._id, "userId", role, false);
    await ctx.db.delete(args.taskId);
    return null;
  },
});
