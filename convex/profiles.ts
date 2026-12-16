import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  DEFAULT_FACULTY,
  DEFAULT_GROUP,
  getOptionalAuthUser,
  getProfileByUserId,
  requireAuth,
} from "./lib/auth";

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalAuthUser(ctx);
    if (!user) return null;

    const profile = await getProfileByUserId(ctx, user._id);
    const avatarUrl = profile?.avatarStorageId
      ? await ctx.storage.getUrl(profile.avatarStorageId)
      : null;

    return {
      userId: user._id,
      name: user.name,
      email: user.email,
      role: profile?.role ?? ("student" as const),
      faculty: profile?.faculty ?? DEFAULT_FACULTY,
      group: profile?.group ?? DEFAULT_GROUP,
      studyYear: profile?.studyYear ?? 3,
      dateOfBirth: profile?.dateOfBirth ?? null,
      avatarUrl: avatarUrl ?? user.image ?? null,
      hasProfile: Boolean(profile),
    };
  },
});

export const ensureProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    const existing = await getProfileByUserId(ctx, user._id);
    if (existing) return existing._id;

    return await ctx.db.insert("userProfiles", {
      userId: user._id,
      role: "student",
      dateOfBirth: Date.UTC(2002, 0, 15),
      faculty: DEFAULT_FACULTY,
      group: DEFAULT_GROUP,
      studyYear: 3,
    });
  },
});

export const updateProfile = mutation({
  args: {
    faculty: v.string(),
    group: v.optional(v.string()),
    studyYear: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const faculty = args.faculty.trim();
    const group = args.group?.trim() || undefined;
    if (!faculty || faculty.length > 120) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Nazwa wydziału musi mieć od 1 do 120 znaków.",
      });
    }
    if (group && group.length > 60) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Nazwa grupy może mieć najwyżej 60 znaków.",
      });
    }
    if (
      args.studyYear !== undefined &&
      (!Number.isInteger(args.studyYear) ||
        args.studyYear < 1 ||
        args.studyYear > 10)
    ) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Rok studiów musi być liczbą od 1 do 10.",
      });
    }

    const existing = await getProfileByUserId(ctx, user._id);
    if (existing) {
      await ctx.db.patch(existing._id, {
        faculty,
        group,
        studyYear: args.studyYear,
      });
      return existing._id;
    }

    return await ctx.db.insert("userProfiles", {
      userId: user._id,
      role: "student",
      dateOfBirth: Date.UTC(2002, 0, 15),
      faculty,
      group,
      studyYear: args.studyYear,
    });
  },
});
