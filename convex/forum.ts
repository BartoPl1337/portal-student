import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import {
  getAccessibleCourseIds,
  getAuthUserSummaryMap,
  getProfileByUserId,
  hasCourseAccess,
  requireCourseMember,
  requireOwner,
  requireProfile,
} from "./lib/auth";

const BATCH_SIZE = 100;

const threadSummaryValidator = v.object({
  _id: v.id("forumPosts"),
  title: v.string(),
  content: v.string(),
  tags: v.array(v.string()),
  courseId: v.union(v.id("courses"), v.null()),
  courseName: v.union(v.string(), v.null()),
  authorId: v.string(),
  authorName: v.string(),
  replyCount: v.number(),
  createdAt: v.number(),
  updatedAt: v.number(),
  canEdit: v.boolean(),
  canDelete: v.boolean(),
});

const replyItemValidator = v.object({
  _id: v.id("forumPosts"),
  content: v.string(),
  authorId: v.string(),
  authorName: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
  canEdit: v.boolean(),
  canDelete: v.boolean(),
});

type MergedThreadCursor = {
  ts: number;
  id: string;
};

function parseMergedCursor(cursor: string | null): MergedThreadCursor | null {
  if (!cursor) return null;
  try {
    const parsed = JSON.parse(cursor) as { ts?: unknown; id?: unknown };
    if (typeof parsed.ts === "number" && typeof parsed.id === "string") {
      return { ts: parsed.ts, id: parsed.id };
    }
  } catch {
    // Nieprawidłowy kursor traktowany jako brak kursora.
  }
  return null;
}

function comparePostsDesc(a: Doc<"forumPosts">, b: Doc<"forumPosts">): number {
  if (b._creationTime !== a._creationTime) {
    return b._creationTime - a._creationTime;
  }
  return a._id < b._id ? 1 : a._id > b._id ? -1 : 0;
}

export const listThreads = query({
  args: {
    courseId: v.optional(v.id("courses")),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(threadSummaryValidator),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const numItems = Math.min(Math.max(args.paginationOpts.numItems, 1), 100);

    let posts: Doc<"forumPosts">[];
    let isDone: boolean;
    let continueCursor: string;
    let splitCursor: string | null | undefined;
    let pageStatus: "SplitRecommended" | "SplitRequired" | null | undefined;

    if (args.courseId) {
      await requireCourseMember(ctx, args.courseId);
      const pageResult = await ctx.db
        .query("forumPosts")
        .withIndex("by_courseId_and_parentPostId", (q) =>
          q.eq("courseId", args.courseId).eq("parentPostId", undefined),
        )
        .order("desc")
        .paginate(args.paginationOpts);
      posts = pageResult.page;
      isDone = pageResult.isDone;
      continueCursor = pageResult.continueCursor;
      splitCursor = pageResult.splitCursor;
      pageStatus = pageResult.pageStatus;
    } else if (role === "admin") {
      const pageResult = await ctx.db
        .query("forumPosts")
        .withIndex("by_parentPostId", (q) => q.eq("parentPostId", undefined))
        .order("desc")
        .paginate(args.paginationOpts);
      posts = pageResult.page;
      isDone = pageResult.isDone;
      continueCursor = pageResult.continueCursor;
      splitCursor = pageResult.splitCursor;
      pageStatus = pageResult.pageStatus;
    } else {
      const accessibleCourseIds = await getAccessibleCourseIds(
        ctx,
        user._id,
        role,
      );
      const cursor = parseMergedCursor(args.paginationOpts.cursor);
      const partitions: Array<Id<"courses"> | undefined> = [
        undefined,
        ...accessibleCourseIds,
      ];

      const partitionLists = await Promise.all(
        partitions.map(async (partitionCourseId) => {
          const collected: Doc<"forumPosts">[] = [];
          const queryBuilder = ctx.db
            .query("forumPosts")
            .withIndex("by_courseId_and_parentPostId", (q) => {
              const base = q
                .eq("courseId", partitionCourseId)
                .eq("parentPostId", undefined);
              return cursor ? base.lte("_creationTime", cursor.ts) : base;
            })
            .order("desc");

          for await (const post of queryBuilder) {
            if (
              cursor &&
              post._creationTime === cursor.ts &&
              post._id >= cursor.id
            ) {
              continue;
            }
            collected.push(post);
            if (collected.length >= numItems + 1) break;
          }
          return collected;
        }),
      );

      const merged = partitionLists.flat().sort(comparePostsDesc);
      isDone = merged.length <= numItems;
      posts = merged.slice(0, numItems);
      const last = posts[posts.length - 1];
      continueCursor =
        !isDone && last
          ? JSON.stringify({ ts: last._creationTime, id: last._id })
          : "";
    }

    const courseIds = new Set<Id<"courses">>(
      posts
        .map((post) => post.courseId)
        .filter((id): id is Id<"courses"> => id !== undefined),
    );
    const [courseDocs, userMap] = await Promise.all([
      Promise.all(Array.from(courseIds).map((id) => ctx.db.get(id))),
      getAuthUserSummaryMap(
        ctx,
        posts.map((post) => post.userId),
      ),
    ]);
    const courseMap = new Map(
      courseDocs
        .filter((course) => course !== null)
        .map((course) => [course._id, course]),
    );

    const page = posts.map((post) => {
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

    return {
      page,
      isDone,
      continueCursor,
      ...(splitCursor !== undefined ? { splitCursor } : {}),
      ...(pageStatus !== undefined ? { pageStatus } : {}),
    };
  },
});

export const getThreadWithReplies = query({
  args: {
    threadId: v.id("forumPosts"),
  },
  returns: v.object({
    thread: v.object({
      _id: v.id("forumPosts"),
      title: v.string(),
      content: v.string(),
      tags: v.array(v.string()),
      courseId: v.union(v.id("courses"), v.null()),
      courseName: v.union(v.string(), v.null()),
      authorId: v.string(),
      authorName: v.string(),
      replyCount: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
      canEdit: v.boolean(),
      canDelete: v.boolean(),
    }),
    replies: v.array(replyItemValidator),
    hasMoreReplies: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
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

    const fetchedReplies = await ctx.db
      .query("forumPosts")
      .withIndex("by_parentPostId", (q) => q.eq("parentPostId", thread._id))
      .order("asc")
      .take(101);
    const hasMoreReplies = fetchedReplies.length > 100;
    const replies = hasMoreReplies
      ? fetchedReplies.slice(0, 100)
      : fetchedReplies;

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
        replyCount: thread.replyCount ?? 0,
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
      hasMoreReplies,
    };
  },
});

export const listReplies = query({
  args: {
    threadId: v.id("forumPosts"),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(replyItemValidator),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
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

    const pageResult = await ctx.db
      .query("forumPosts")
      .withIndex("by_parentPostId", (q) => q.eq("parentPostId", thread._id))
      .order("asc")
      .paginate(args.paginationOpts);

    const userMap = await getAuthUserSummaryMap(
      ctx,
      pageResult.page.map((reply) => reply.userId),
    );

    return {
      ...pageResult,
      page: pageResult.page.map((reply) => ({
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
  returns: v.id("forumPosts"),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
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
        let shouldNotify = true;
        if (parent.courseId) {
          const parentAuthorProfile = await getProfileByUserId(
            ctx,
            parent.userId,
          );
          shouldNotify = parentAuthorProfile
            ? await hasCourseAccess(
                ctx,
                parent.courseId,
                parent.userId,
                parentAuthorProfile.role,
              )
            : false;
        }
        if (shouldNotify) {
          await ctx.db.insert("notifications", {
            userId: parent.userId,
            type: "forum_reply",
            content: `${user.name} odpowiedział w wątku „${parent.title}”`,
            href: `/forum?thread=${parent._id}`,
            isRead: false,
          });
        }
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
  returns: v.id("forumPosts"),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const existing = await ctx.db.get(args.postId);
    const post = requireOwner(existing, user._id, "userId", role);

    // Byli uczestnicy kursu nie mogą modyfikować wpisów w przedmiocie,
    // do którego utracili dostęp (administrator zachowuje uprawnienia moderacji).
    if (post.courseId) {
      await requireCourseMember(ctx, post.courseId);
    }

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

export const deleteRepliesBatch = internalMutation({
  args: {
    parentPostId: v.id("forumPosts"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const replies = await ctx.db
      .query("forumPosts")
      .withIndex("by_parentPostId", (q) =>
        q.eq("parentPostId", args.parentPostId),
      )
      .take(BATCH_SIZE + 1);

    const batch = replies.slice(0, BATCH_SIZE);
    for (const reply of batch) {
      await ctx.db.delete(reply._id);
    }

    if (replies.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(0, internal.forum.deleteRepliesBatch, {
        parentPostId: args.parentPostId,
      });
    }
    return null;
  },
});

export const deletePost = mutation({
  args: {
    postId: v.id("forumPosts"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const existing = await ctx.db.get(args.postId);
    const post = requireOwner(existing, user._id, "userId", role);

    // Byli uczestnicy kursu nie mogą usuwać wpisów z przedmiotu po utracie dostępu.
    if (post.courseId) {
      await requireCourseMember(ctx, post.courseId);
    }

    if (!post.parentPostId) {
      const replies = await ctx.db
        .query("forumPosts")
        .withIndex("by_parentPostId", (q) => q.eq("parentPostId", post._id))
        .take(BATCH_SIZE + 1);
      const batch = replies.slice(0, BATCH_SIZE);
      for (const reply of batch) {
        await ctx.db.delete(reply._id);
      }
      if (replies.length > BATCH_SIZE) {
        await ctx.scheduler.runAfter(0, internal.forum.deleteRepliesBatch, {
          parentPostId: post._id,
        });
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
