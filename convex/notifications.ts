import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getEffectiveRole, requireAuth, requireOwner } from "./lib/auth";

export const listMine = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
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
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_and_isRead", (q) =>
        q.eq("userId", user._id).eq("isRead", false),
      )
      .take(100);

    const unreadMessages = unread.filter(
      (item) => item.type === "new_message",
    ).length;

    return {
      total: unread.length,
      messages: unreadMessages,
      hasMore: unread.length === 100,
    };
  },
});

export const markRead = mutation({
  args: {
    notificationId: v.id("notifications"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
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

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_userId_and_isRead", (q) =>
        q.eq("userId", user._id).eq("isRead", false),
      )
      .take(100);

    for (const item of unread) {
      await ctx.db.patch(item._id, { isRead: true });
    }
    return unread.length;
  },
});
