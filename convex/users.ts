import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { createAuth } from "./auth";
import {
  DEFAULT_FACULTY,
  DEFAULT_GROUP,
  getAuthUserSummaryMap,
  getOptionalAuthUser,
  getProfileByUserId,
  requireRole,
} from "./lib/auth";

const roleValidator = v.union(
  v.literal("student"),
  v.literal("teacher"),
  v.literal("admin"),
);

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalAuthUser(ctx);
    if (!user) return null;

    const profile = await getProfileByUserId(ctx, user._id);
    return {
      user,
      profile: profile
        ? {
            _id: profile._id,
            role: profile.role,
            faculty: profile.faculty,
            group: profile.group ?? DEFAULT_GROUP,
            studyYear: profile.studyYear ?? null,
            dateOfBirth: profile.dateOfBirth,
          }
        : null,
    };
  },
});

export const listUsers = query({
  args: {
    role: v.optional(roleValidator),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
    const limit = Math.min(Math.max(args.limit ?? 100, 1), 200);

    const profiles = args.role
      ? await ctx.db
          .query("userProfiles")
          .withIndex("by_role", (q) => q.eq("role", args.role!))
          .take(limit)
      : await ctx.db.query("userProfiles").take(limit);

    const userMap = await getAuthUserSummaryMap(
      ctx,
      profiles.map((profile) => profile.userId),
    );

    return profiles
      .map((profile) => {
        const authUser = userMap.get(profile.userId);
        return {
          profileId: profile._id,
          userId: profile.userId,
          name: authUser?.name ?? "Użytkownik",
          email: authUser?.email ?? "",
          role: profile.role,
          faculty: profile.faculty,
          group: profile.group ?? DEFAULT_GROUP,
          studyYear: profile.studyYear ?? null,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, "pl-PL"));
  },
});

export const updateUserRole = mutation({
  args: {
    targetUserId: v.string(),
    role: roleValidator,
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireRole(ctx, ["admin"]);

    const targetProfile = await getProfileByUserId(ctx, args.targetUserId);
    if (!targetProfile) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono profilu wybranego użytkownika.",
      });
    }

    if (args.targetUserId === admin._id && args.role !== "admin") {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Administrator nie może odebrać uprawnień samemu sobie.",
      });
    }

    if (targetProfile.role === "admin" && args.role !== "admin") {
      const admins = await ctx.db
        .query("userProfiles")
        .withIndex("by_role", (q) => q.eq("role", "admin"))
        .take(2);
      if (admins.length <= 1) {
        throw new ConvexError({
          code: "INVALID_ARGUMENT",
          message: "W systemie musi pozostać co najmniej jeden administrator.",
        });
      }
    }

    await ctx.db.patch(targetProfile._id, { role: args.role });
    return { userId: args.targetUserId, role: args.role };
  },
});

export const updateUserProfileByAdmin = mutation({
  args: {
    targetUserId: v.string(),
    faculty: v.string(),
    group: v.optional(v.string()),
    studyYear: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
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

    const targetProfile = await getProfileByUserId(ctx, args.targetUserId);
    if (!targetProfile) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono profilu wybranego użytkownika.",
      });
    }

    await ctx.db.patch(targetProfile._id, {
      faculty,
      group,
      studyYear: args.studyYear,
    });
    return targetProfile._id;
  },
});

// Wewnętrzna mutacja do zakładania kont przez administratora / CLI z profilem RBAC.
export const createUserWithProfile = internalMutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    role: v.optional(roleValidator),
    faculty: v.optional(v.string()),
    group: v.optional(v.string()),
    studyYear: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const auth = createAuth(ctx, { allowSignUp: true });
    const { user } = await auth.api.signUpEmail({
      body: {
        email: args.email,
        password: args.password,
        name: args.name,
      },
    });

    const userId = user.id;
    const role = args.role ?? "student";

    const existingProfile = await getProfileByUserId(ctx, userId);
    if (!existingProfile) {
      await ctx.db.insert("userProfiles", {
        userId,
        role,
        dateOfBirth: Date.UTC(2002, 0, 15),
        faculty: args.faculty?.trim() || DEFAULT_FACULTY,
        group:
          args.group?.trim() ||
          (role === "student" ? DEFAULT_GROUP : undefined),
        studyYear: args.studyYear ?? (role === "student" ? 3 : undefined),
      });
    }

    return { userId, role };
  },
});
