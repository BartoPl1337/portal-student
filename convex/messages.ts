import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  getAuthUserSummaryMap,
  requireConversationMember,
  requireProfile,
  roleValidator,
} from "./lib/auth";

const conversationSummaryValidator = v.object({
  _id: v.id("conversations"),
  title: v.string(),
  participants: v.array(
    v.object({
      userId: v.string(),
      name: v.string(),
    }),
  ),
  lastMessageAt: v.number(),
  lastMessagePreview: v.string(),
  unread: v.boolean(),
});

const contactItemValidator = v.object({
  userId: v.string(),
  name: v.string(),
  role: roleValidator,
  faculty: v.string(),
});

const messageItemValidator = v.object({
  _id: v.id("messages"),
  content: v.string(),
  userId: v.string(),
  authorName: v.string(),
  isMine: v.boolean(),
  createdAt: v.number(),
});

function buildDirectKey(userA: string, userB: string): string {
  return [userA, userB].sort().join(":");
}

export const listConversations = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(conversationSummaryValidator),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
    const pageResult = await ctx.db
      .query("conversationMembers")
      .withIndex("by_userId_and_lastMessageAt", (q) =>
        q.eq("userId", user._id),
      )
      .order("desc")
      .paginate(args.paginationOpts);

    const conversations = await Promise.all(
      pageResult.page.map(async (membership) => {
        const [conversation, allMembers] = await Promise.all([
          ctx.db.get(membership.conversationId),
          ctx.db
            .query("conversationMembers")
            .withIndex("by_conversationId", (q) =>
              q.eq("conversationId", membership.conversationId),
            )
            .take(20),
        ]);
        if (!conversation) return null;
        return { conversation, membership, allMembers };
      }),
    );

    const valid = conversations.filter((item) => item !== null);
    const allUserIds = valid.flatMap((item) =>
      item.allMembers.map((member) => member.userId),
    );
    const userMap = await getAuthUserSummaryMap(ctx, allUserIds);

    return {
      ...pageResult,
      page: valid.map(({ conversation, membership, allMembers }) => {
        const others = allMembers
          .filter((member) => member.userId !== user._id)
          .map((member) => ({
            userId: member.userId,
            name: userMap.get(member.userId)?.name ?? "Użytkownik",
          }));

        const title =
          conversation.title ??
          (others.length > 0
            ? others.map((person) => person.name).join(", ")
            : "Rozmowa");

        const lastMessageAt =
          conversation.lastMessageAt ?? conversation._creationTime;
        const lastReadAt = membership.lastReadAt ?? 0;

        return {
          _id: conversation._id,
          title,
          participants: others,
          lastMessageAt,
          lastMessagePreview: conversation.lastMessagePreview ?? "",
          unread:
            lastMessageAt > lastReadAt &&
            Boolean(conversation.lastMessagePreview),
        };
      }),
    };
  },
});

export const getConversation = query({
  args: {
    conversationId: v.id("conversations"),
  },
  returns: v.union(v.null(), conversationSummaryValidator),
  handler: async (ctx, args) => {
    const { user, membership } = await requireConversationMember(
      ctx,
      args.conversationId,
    );
    const [conversation, allMembers] = await Promise.all([
      ctx.db.get(args.conversationId),
      ctx.db
        .query("conversationMembers")
        .withIndex("by_conversationId", (q) =>
          q.eq("conversationId", args.conversationId),
        )
        .take(20),
    ]);
    if (!conversation) return null;

    const userMap = await getAuthUserSummaryMap(
      ctx,
      allMembers.map((member) => member.userId),
    );
    const others = allMembers
      .filter((member) => member.userId !== user._id)
      .map((member) => ({
        userId: member.userId,
        name: userMap.get(member.userId)?.name ?? "Użytkownik",
      }));
    const title =
      conversation.title ??
      (others.length > 0
        ? others.map((person) => person.name).join(", ")
        : "Rozmowa");
    const lastMessageAt =
      conversation.lastMessageAt ?? conversation._creationTime;
    const lastReadAt = membership.lastReadAt ?? 0;

    return {
      _id: conversation._id,
      title,
      participants: others,
      lastMessageAt,
      lastMessagePreview: conversation.lastMessagePreview ?? "",
      unread:
        lastMessageAt > lastReadAt && Boolean(conversation.lastMessagePreview),
    };
  },
});

export const listContacts = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(contactItemValidator),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
    const pageResult = await ctx.db
      .query("userProfiles")
      .paginate(args.paginationOpts);
    const otherProfiles = pageResult.page.filter(
      (profile) => profile.userId !== user._id,
    );
    const userMap = await getAuthUserSummaryMap(
      ctx,
      otherProfiles.map((profile) => profile.userId),
    );

    return {
      ...pageResult,
      page: otherProfiles.map((profile) => ({
        userId: profile.userId,
        name: userMap.get(profile.userId)?.name ?? "Użytkownik",
        role: profile.role,
        faculty: profile.faculty,
      })),
    };
  },
});

export const listMessages = query({
  args: {
    conversationId: v.id("conversations"),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(messageItemValidator),
  handler: async (ctx, args) => {
    const { user } = await requireConversationMember(ctx, args.conversationId);
    const result = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .order("desc")
      .paginate(args.paginationOpts);

    const userMap = await getAuthUserSummaryMap(
      ctx,
      result.page.map((msg) => msg.userId),
    );

    return {
      ...result,
      page: result.page.map((msg) => ({
        _id: msg._id,
        content: msg.content,
        userId: msg.userId,
        authorName: userMap.get(msg.userId)?.name ?? "Użytkownik",
        isMine: msg.userId === user._id,
        createdAt: msg._creationTime,
      })),
    };
  },
});

export const startConversation = mutation({
  args: {
    otherUserId: v.string(),
  },
  returns: v.id("conversations"),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
    if (args.otherUserId === user._id) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Nie możesz rozpocząć rozmowy z samym sobą.",
      });
    }

    const otherProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", args.otherUserId))
      .first();
    if (!otherProfile) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono wybranego użytkownika.",
      });
    }

    const directKey = buildDirectKey(user._id, args.otherUserId);
    const existingByKey = await ctx.db
      .query("conversations")
      .withIndex("by_directKey", (q) => q.eq("directKey", directKey))
      .first();
    if (existingByKey) {
      return existingByKey._id;
    }

    // Zgodność wsteczna ze starszymi rozmowami bez zapisanego directKey.
    for await (const membership of ctx.db
      .query("conversationMembers")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))) {
      const members = await ctx.db
        .query("conversationMembers")
        .withIndex("by_conversationId", (q) =>
          q.eq("conversationId", membership.conversationId),
        )
        .take(5);
      if (
        members.length === 2 &&
        members.some((member) => member.userId === args.otherUserId)
      ) {
        await ctx.db.patch(membership.conversationId, { directKey });
        return membership.conversationId;
      }
    }

    const now = Date.now();
    const conversationId: Id<"conversations"> = await ctx.db.insert(
      "conversations",
      {
        directKey,
        lastMessageAt: now,
        lastMessagePreview: "",
      },
    );
    await ctx.db.insert("conversationMembers", {
      conversationId,
      userId: user._id,
      lastReadAt: now,
      lastMessageAt: now,
    });
    await ctx.db.insert("conversationMembers", {
      conversationId,
      userId: args.otherUserId,
      lastReadAt: now,
      lastMessageAt: now,
    });
    return conversationId;
  },
});

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
  },
  returns: v.id("messages"),
  handler: async (ctx, args) => {
    const { user, membership } = await requireConversationMember(
      ctx,
      args.conversationId,
    );
    const content = args.content.trim();
    if (!content || content.length > 2000) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Wiadomość musi mieć od 1 do 2000 znaków.",
      });
    }

    const now = Date.now();
    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      userId: user._id,
      content,
    });

    await ctx.db.patch(args.conversationId, {
      lastMessageAt: now,
      lastMessagePreview:
        content.length > 100 ? content.slice(0, 97) + "…" : content,
    });

    const members = await ctx.db
      .query("conversationMembers")
      .withIndex("by_conversationId", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .take(50);

    for (const member of members) {
      await ctx.db.patch(member._id, {
        lastMessageAt: now,
        ...(member._id === membership._id ? { lastReadAt: now } : {}),
      });
      if (member.userId === user._id) continue;
      await ctx.db.insert("notifications", {
        userId: member.userId,
        type: "new_message",
        content: `${user.name}: ${content.slice(0, 80)}`,
        href: `/messages?conversation=${args.conversationId}`,
        isRead: false,
      });
    }

    return messageId;
  },
});

export const markConversationRead = mutation({
  args: {
    conversationId: v.id("conversations"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { membership } = await requireConversationMember(
      ctx,
      args.conversationId,
    );
    await ctx.db.patch(membership._id, { lastReadAt: Date.now() });
    return null;
  },
});
