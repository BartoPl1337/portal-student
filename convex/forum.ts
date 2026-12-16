import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  getAccessibleCourseIds,
  getAuthUserSummaryMap,
  getEffectiveRole,
  requireAuth,
  requireCourseMember,
  requireOwner,
} from "./lib/auth";

export const listThreads = query({
  args: {
    courseId: v.optional(v.id("courses")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
    const limit = Math.min(Math.max(args.limit ?? 30, 1), 100);

    if (args.courseId) {
      await requireCourseMember(ctx, args.courseId);
    }
    const accessibleCourseIds = await getAccessibleCourseIds(
      ctx,
      user._id,
      role,
    );

    const topLevel = await ctx.db
      .query("forumPosts")
      .withIndex("by_parentPostId", (q) => q.eq("parentPostId", undefined))
      .order("desc")
      .take(100);

    const filtered = topLevel
      .filter((post) => {
        if (args.courseId) return post.courseId === args.courseId;
        return !post.courseId || accessibleCourseIds.has(post.courseId);
      })
      .slice(0, limit);

    const courseIds = new Set<Id<"courses">>(
      filtered
        .map((post) => post.courseId)
        .filter((id): id is Id<"courses"> => id !== undefined),
    );
    const [courseDocs, userMap] = await Promise.all([
      Promise.all(Array.from(courseIds).map((id) => ctx.db.get(id))),
      getAuthUserSummaryMap(
        ctx,
        filtered.map((post) => post.userId),
      ),
    ]);
    const courseMap = new Map(
      courseDocs
        .filter((course) => course !== null)
        .map((course) => [course._id, course]),
    );

    return filtered.map((post) => {
      const course = post.courseId ? courseMap.get(post.courseId) : null;
      return {
        _id: post._id,
        title: post.title,
        content: post.content,
        tags: post.tags,
        courseId: post.courseId ?? null,
        courseName: course?.shortName ?? course?.name ?? null,
        authorId: post.userId,
        authorName: userMap.get(post.userId)?.name ?? "Użytkownik",
        replyCount: post.replyCount ?? 0,
        createdAt: post._creationTime,
        updatedAt: post.updatedAt,
        canEdit: post.userId === user._id || role === "admin",
        canDelete: post.userId === user._id || role === "admin",
      };
    });
  },
});

export const getThreadWithReplies = query({
  args: {
    threadId: v.id("forumPosts"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
    const thread = await ctx.db.get(args.threadId);
    if (!thread || thread.parentPostId !== undefined) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono wątku na forum.",
      });
    }

    if (thread.courseId) {
      await requireCourseMember(ctx, thread.courseId);
    }

    const replies = await ctx.db
      .query("forumPosts")
      .withIndex("by_parentPostId", (q) => q.eq("parentPostId", thread._id))
      .order("asc")
      .take(100);

    const [course, userMap] = await Promise.all([
      thread.courseId ? ctx.db.get(thread.courseId) : Promise.resolve(null),
      getAuthUserSummaryMap(ctx, [
        thread.userId,
        ...replies.map((reply) => reply.userId),
      ]),
    ]);

    return {
      thread: {
        _id: thread._id,
        title: thread.title,
        content: thread.content,
        tags: thread.tags,
        courseId: thread.courseId ?? null,
        courseName: course?.shortName ?? course?.name ?? null,
        authorId: thread.userId,
        authorName: userMap.get(thread.userId)?.name ?? "Użytkownik",
        createdAt: thread._creationTime,
        updatedAt: thread.updatedAt,
        canEdit: thread.userId === user._id || role === "admin",
        canDelete: thread.userId === user._id || role === "admin",
      },
      replies: replies.map((reply) => ({
        _id: reply._id,
        content: reply.content,
        authorId: reply.userId,
        authorName: userMap.get(reply.userId)?.name ?? "Użytkownik",
        createdAt: reply._creationTime,
        updatedAt: reply.updatedAt,
        canEdit: reply.userId === user._id || role === "admin",
        canDelete: reply.userId === user._id || role === "admin",
      })),
    };
  },
});

export const createPost = mutation({
  args: {
    parentPostId: v.optional(v.id("forumPosts")),
    courseId: v.optional(v.id("courses")),
    title: v.string(),
    content: v.string(),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const title = args.title.trim();
    const content = args.content.trim();
    const tags = (args.tags ?? [])
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0 && tag.length <= 32)
      .slice(0, 5);

    if (!content || content.length > 4000) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Treść wpisu musi mieć od 1 do 4000 znaków.",
      });
    }

    const now = Date.now();

    if (args.parentPostId) {
      const parent = await ctx.db.get(args.parentPostId);
      if (!parent || parent.parentPostId !== undefined) {
        throw new ConvexError({
          code: "NOT_FOUND",
          message: "Nie znaleziono wątku nadrzędnego.",
        });
      }
      if (parent.courseId) {
        await requireCourseMember(ctx, parent.courseId);
      }

      const replyId = await ctx.db.insert("forumPosts", {
        userId: user._id,
        courseId: parent.courseId,
        parentPostId: parent._id,
        title: title || `Re: ${parent.title}`,
        content,
        tags: parent.tags,
        replyCount: 0,
        updatedAt: now,
      });

      await ctx.db.patch(parent._id, {
        replyCount: (parent.replyCount ?? 0) + 1,
        updatedAt: now,
      });

      if (parent.userId !== user._id) {
        await ctx.db.insert("notifications", {
          userId: parent.userId,
          type: "forum_reply",
          content: `${user.name} odpowiedział w wątku „${parent.title}”`,
          href: `/forum?thread=${parent._id}`,
          isRead: false,
        });
      }

      return replyId;
    }

    if (!title || title.length > 140) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Tytuł wątku musi mieć od 1 do 140 znaków.",
      });
    }

    if (args.courseId) {
      await requireCourseMember(ctx, args.courseId);
    }

    return await ctx.db.insert("forumPosts", {
      userId: user._id,
      courseId: args.courseId,
      title,
      content,
      tags,
      replyCount: 0,
      updatedAt: now,
    });
  },
});

export const updatePost = mutation({
  args: {
    postId: v.id("forumPosts"),
    title: v.optional(v.string()),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
    const post = requireOwner(
      await ctx.db.get(args.postId),
      user._id,
      "userId",
      role,
    );

    const content = args.content.trim();
    if (!content || content.length > 4000) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Treść wpisu musi mieć od 1 do 4000 znaków.",
      });
    }

    const nextTitle =
      args.title !== undefined ? args.title.trim() : post.title;
    if (!post.parentPostId && (!nextTitle || nextTitle.length > 140)) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Tytuł wątku musi mieć od 1 do 140 znaków.",
      });
    }

    await ctx.db.patch(args.postId, {
      title: nextTitle,
      content,
      updatedAt: Date.now(),
    });
    return args.postId;
  },
});

export const deletePost = mutation({
  args: {
    postId: v.id("forumPosts"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
    const post = requireOwner(
      await ctx.db.get(args.postId),
      user._id,
      "userId",
      role,
    );

    if (!post.parentPostId) {
      const replies = await ctx.db
        .query("forumPosts")
        .withIndex("by_parentPostId", (q) => q.eq("parentPostId", post._id))
        .take(500);
      for (const reply of replies) {
        await ctx.db.delete(reply._id);
      }
    } else {
      const parent = await ctx.db.get(post.parentPostId);
      if (parent) {
        await ctx.db.patch(parent._id, {
          replyCount: Math.max(0, (parent.replyCount ?? 1) - 1),
        });
      }
    }

    await ctx.db.delete(args.postId);
    return null;
  },
});
