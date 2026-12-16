import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  requireCourseMember,
  requireOwner,
  requireProfile,
} from "./lib/auth";

const taskItemValidator = v.object({
  _id: v.id("userTasks"),
  title: v.string(),
  courseId: v.union(v.id("courses"), v.null()),
  courseLabel: v.string(),
  dueDate: v.number(),
  isCompleted: v.boolean(),
  isUrgent: v.boolean(),
});

export const listMine = query({
  args: {
    paginationOpts: paginationOptsValidator,
    isCompleted: v.optional(v.boolean()),
  },
  returns: paginationResultValidator(taskItemValidator),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
    const pageResult =
      args.isCompleted !== undefined
        ? await ctx.db
            .query("userTasks")
            .withIndex("by_userId_and_isCompleted_and_dueDate", (q) =>
              q.eq("userId", user._id).eq("isCompleted", args.isCompleted!),
            )
            .paginate(args.paginationOpts)
        : await ctx.db
            .query("userTasks")
            .withIndex("by_userId_and_dueDate", (q) => q.eq("userId", user._id))
            .paginate(args.paginationOpts);

    const courseIds = new Set(
      pageResult.page
        .map((task) => task.courseId)
        .filter((id) => id !== undefined),
    );
    const courses = await Promise.all(
      Array.from(courseIds).map((id) => ctx.db.get(id)),
    );
    const courseNames = new Map(
      courses
        .filter((course) => course !== null)
        .map((course) => [course._id, course.shortName ?? course.name]),
    );

    return {
      ...pageResult,
      page: pageResult.page.map((task) => ({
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
      })),
    };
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
  returns: v.id("userTasks"),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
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
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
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
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    requireOwner(await ctx.db.get(args.taskId), user._id, "userId", role, false);
    await ctx.db.delete(args.taskId);
    return null;
  },
});
