import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getOptionalAuthUser,
  getProfileByUserId,
  requireProfile,
  roleValidator,
} from "./lib/auth";

const profileMeValidator = v.union(
  v.null(),
  v.object({
    userId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.union(roleValidator, v.null()),
    faculty: v.union(v.string(), v.null()),
    group: v.union(v.string(), v.null()),
    studyYear: v.union(v.number(), v.null()),
    dateOfBirth: v.union(v.number(), v.null()),
    avatarUrl: v.union(v.string(), v.null()),
    hasProfile: v.boolean(),
  }),
);

export const me = query({
  args: {},
  returns: profileMeValidator,
  handler: async (ctx) => {
    const user = await getOptionalAuthUser(ctx);
    if (!user) return null;

    const profile = await getProfileByUserId(ctx, user._id);
    if (!profile) {
      return {
        userId: user._id,
        name: user.name,
        email: user.email,
        role: null,
        faculty: null,
        group: null,
        studyYear: null,
        dateOfBirth: null,
        avatarUrl: user.image,
        hasProfile: false,
      };
    }

    const avatarUrl = profile.avatarStorageId
      ? `/api/files?avatar=${encodeURIComponent(user._id)}`
      : user.image;

    return {
      userId: user._id,
      name: user.name,
      email: user.email,
      role: profile.role,
      faculty: profile.faculty,
      group: profile.group ?? null,
      studyYear: profile.studyYear ?? null,
      dateOfBirth: profile.dateOfBirth ?? null,
      avatarUrl,
      hasProfile: true,
    };
  },
});

export const updateProfile = mutation({
  args: {
    faculty: v.string(),
    group: v.optional(v.string()),
    studyYear: v.optional(v.number()),
  },
  returns: v.id("userProfiles"),
  handler: async (ctx, args) => {
    const { profile } = await requireProfile(ctx);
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

    await ctx.db.patch(profile._id, {
      faculty,
      group,
      studyYear: args.studyYear,
    });
    return profile._id;
  },
});
