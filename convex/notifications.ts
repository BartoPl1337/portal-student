import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireOwner, requireProfile } from "./lib/auth";

export const notificationTypeValidator = v.union(
  v.literal("new_message"),
  v.literal("forum_reply"),
  v.literal("new_material"),
  v.literal("new_announcement"),
  v.literal("new_grade"),
);

const notificationItemValidator = v.object({
  _id: v.id("notifications"),
  type: notificationTypeValidator,
  content: v.string(),
  isRead: v.boolean(),
  href: v.string(),
  createdAt: v.number(),
});

const BATCH_SIZE = 100;

export const listMine = query({
  args: {
    limit: v.optional(v.number()),
  },
  returns: v.array(notificationItemValidator),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
    const limit = Math.min(Math.max(args.limit ?? 25, 1), 100);
    const items = await ctx.db
      .query("notifications")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(limit);

    return items.map((item) => ({
      _id: item._id,
      type: item.type,
      content: item.content,
      isRead: item.isRead,
      href:
        item.href ??
        (item.type === "new_message"
          ? "/messages"
          : item.type === "forum_reply"
            ? "/forum"
            : item.type === "new_announcement"
              ? "/announcements"
              : "/courses"),
      createdAt: item._creationTime,
    }));
  },
});

export const unreadCount = query({
  args: {},
  returns: v.object({
    total: v.number(),
    messages: v.number(),
    hasMore: v.boolean(),
  }),
  handler: async (ctx) => {
    const { user } = await requireProfile(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_and_isRead", (q) =>
        q.eq("userId", user._id).eq("isRead", false),
      )
      .take(101);

    const hasMore = unread.length > 100;
    const bounded = hasMore ? unread.slice(0, 100) : unread;
    const unreadMessages = bounded.filter(
      (item) => item.type === "new_message",
    ).length;

    return {
      total: bounded.length,
      messages: unreadMessages,
      hasMore,
    };
  },
});

export const markRead = mutation({
  args: {
    notificationId: v.id("notifications"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const doc = requireOwner(
      await ctx.db.get(args.notificationId),
      user._id,
      "userId",
      role,
      false,
    );
    if (!doc.isRead) {
      await ctx.db.patch(args.notificationId, { isRead: true });
    }
    return null;
  },
});

export const markAllReadBatch = internalMutation({
  args: {
    userId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_and_isRead", (q) =>
        q.eq("userId", args.userId).eq("isRead", false),
      )
      .take(BATCH_SIZE + 1);

    const batch = unread.slice(0, BATCH_SIZE);
    for (const item of batch) {
      await ctx.db.patch(item._id, { isRead: true });
    }

    if (unread.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(0, internal.notifications.markAllReadBatch, {
        userId: args.userId,
      });
    }
    return null;
  },
});

export const markAllRead = mutation({
  args: {},
  returns: v.object({
    marked: v.number(),
    scheduledMore: v.boolean(),
  }),
  handler: async (ctx) => {
    const { user } = await requireProfile(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_and_isRead", (q) =>
        q.eq("userId", user._id).eq("isRead", false),
      )
      .take(BATCH_SIZE + 1);

    const batch = unread.slice(0, BATCH_SIZE);
    for (const item of batch) {
      await ctx.db.patch(item._id, { isRead: true });
    }

    const scheduledMore = unread.length > BATCH_SIZE;
    if (scheduledMore) {
      await ctx.scheduler.runAfter(0, internal.notifications.markAllReadBatch, {
        userId: user._id,
      });
    }
    return { marked: batch.length, scheduledMore };
  },
});

export const notifyCourseParticipantsBatch = internalMutation({
  args: {
    courseId: v.id("courses"),
    excludeUserId: v.string(),
    type: notificationTypeValidator,
    content: v.string(),
    href: v.string(),
    cursor: v.union(v.string(), v.null()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const page = await ctx.db
      .query("courseParticipants")
      .withIndex("by_courseId", (q) => q.eq("courseId", args.courseId))
      .paginate({ numItems: BATCH_SIZE, cursor: args.cursor });

    for (const participant of page.page) {
      if (participant.userId === args.excludeUserId) continue;
      await ctx.db.insert("notifications", {
        userId: participant.userId,
        type: args.type,
        content: args.content,
        href: args.href,
        isRead: false,
      });
    }

    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.notifications.notifyCourseParticipantsBatch,
        {
          ...args,
          cursor: page.continueCursor,
        },
      );
    }
    return null;
  },
});
