import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import { createAuth } from "./auth";
import {
  authUserSummaryValidator,
  getAuthUserSummaryMap,
  getOptionalAuthUser,
  getProfileByUserId,
  requireRole,
  roleValidator,
  type UserRole,
} from "./lib/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REASSIGN_BATCH_SIZE = 100;

const userListItemValidator = v.object({
  profileId: v.id("userProfiles"),
  userId: v.string(),
  name: v.string(),
  email: v.string(),
  role: roleValidator,
  faculty: v.string(),
  group: v.union(v.string(), v.null()),
  studyYear: v.union(v.number(), v.null()),
});

function validateProfileFields(args: {
  faculty?: string;
  group?: string;
  studyYear?: number;
  requireFaculty?: boolean;
}) {
  const faculty = args.faculty?.trim() ?? "";
  const group = args.group?.trim() || undefined;
  if (args.requireFaculty && (!faculty || faculty.length > 120)) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Nazwa wydziału musi mieć od 1 do 120 znaków.",
    });
  }
  if (!args.requireFaculty && faculty.length > 120) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Nazwa wydziału może mieć najwyżej 120 znaków.",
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
  return { faculty, group };
}

async function provisionUserWithProfile(
  ctx: MutationCtx,
  args: {
    email: string;
    password: string;
    name: string;
    role?: UserRole;
    faculty?: string;
    group?: string;
    studyYear?: number;
    dateOfBirth?: number;
  },
): Promise<{ userId: string; role: UserRole }> {
  const email = args.email.trim().toLowerCase();
  const name = args.name.trim();
  const password = args.password;

  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Podaj poprawny adres e-mail.",
    });
  }
  if (!name || name.length > 120) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Imię i nazwisko musi mieć od 1 do 120 znaków.",
    });
  }
  if (password.length < 8 || password.length > 128) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Hasło musi mieć od 8 do 128 znaków.",
    });
  }

  const { faculty, group } = validateProfileFields({
    faculty: args.faculty,
    group: args.group,
    studyYear: args.studyYear,
    requireFaculty: false,
  });

  if (
    args.dateOfBirth !== undefined &&
    !Number.isFinite(args.dateOfBirth)
  ) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Nieprawidłowa data urodzenia.",
    });
  }

  const existingAuthUser = await ctx.runQuery(
    components.betterAuth.adapter.findOne,
    {
      model: "user",
      where: [{ field: "email", value: email }],
    },
  );
  if (existingAuthUser) {
    throw new ConvexError({
      code: "CONFLICT",
      message: "Konto z tym adresem e-mail już istnieje.",
    });
  }

  const auth = createAuth(ctx, { allowSignUp: true });
  const { user } = await auth.api.signUpEmail({
    body: {
      email,
      password,
      name,
    },
  });

  const userId = user.id;
  const role: UserRole = args.role ?? "student";

  const existingProfile = await getProfileByUserId(ctx, userId);
  if (!existingProfile) {
    await ctx.db.insert("userProfiles", {
      userId,
      role,
      dateOfBirth: args.dateOfBirth,
      faculty,
      group,
      studyYear: args.studyYear,
    });
  }

  return { userId, role };
}

export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      user: authUserSummaryValidator,
      profile: v.union(
        v.null(),
        v.object({
          _id: v.id("userProfiles"),
          role: roleValidator,
          faculty: v.string(),
          group: v.union(v.string(), v.null()),
          studyYear: v.union(v.number(), v.null()),
          dateOfBirth: v.union(v.number(), v.null()),
        }),
      ),
    }),
  ),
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
            group: profile.group ?? null,
            studyYear: profile.studyYear ?? null,
            dateOfBirth: profile.dateOfBirth ?? null,
          }
        : null,
    };
  },
});

export const listUsers = query({
  args: {
    role: v.optional(roleValidator),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(userListItemValidator),
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);

    const pageResult = args.role
      ? await ctx.db
          .query("userProfiles")
          .withIndex("by_role", (q) => q.eq("role", args.role!))
          .paginate(args.paginationOpts)
      : await ctx.db.query("userProfiles").paginate(args.paginationOpts);

    const userMap = await getAuthUserSummaryMap(
      ctx,
      pageResult.page.map((profile) => profile.userId),
    );

    return {
      ...pageResult,
      page: pageResult.page.map((profile) => {
        const authUser = userMap.get(profile.userId);
        return {
          profileId: profile._id,
          userId: profile.userId,
          name: authUser?.name ?? "Użytkownik",
          email: authUser?.email ?? "",
          role: profile.role,
          faculty: profile.faculty,
          group: profile.group ?? null,
          studyYear: profile.studyYear ?? null,
        };
      }),
    };
  },
});

export const reassignCoursesBatch = internalMutation({
  args: {
    previousTeacherId: v.string(),
    newTeacherId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const courses = await ctx.db
      .query("courses")
      .withIndex("by_teacherId", (q) =>
        q.eq("teacherId", args.previousTeacherId),
      )
      .take(REASSIGN_BATCH_SIZE + 1);

    const batch = courses.slice(0, REASSIGN_BATCH_SIZE);
    const now = Date.now();
    for (const course of batch) {
      await ctx.db.patch(course._id, {
        teacherId: args.newTeacherId,
        updatedAt: now,
      });
    }

    if (courses.length > REASSIGN_BATCH_SIZE) {
      await ctx.scheduler.runAfter(0, internal.users.reassignCoursesBatch, {
        previousTeacherId: args.previousTeacherId,
        newTeacherId: args.newTeacherId,
      });
    }
    return null;
  },
});

export const updateUserRole = mutation({
  args: {
    targetUserId: v.string(),
    role: roleValidator,
  },
  returns: v.object({
    userId: v.string(),
    role: roleValidator,
  }),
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

    // Po degradacji z roli prowadzącego lub administratora na studenta
    // przekaż prowadzone przedmioty administratorowi wykonującemu zmianę.
    if (
      (targetProfile.role === "teacher" || targetProfile.role === "admin") &&
      args.role === "student"
    ) {
      const courses = await ctx.db
        .query("courses")
        .withIndex("by_teacherId", (q) =>
          q.eq("teacherId", args.targetUserId),
        )
        .take(REASSIGN_BATCH_SIZE + 1);
      const batch = courses.slice(0, REASSIGN_BATCH_SIZE);
      const now = Date.now();
      for (const course of batch) {
        await ctx.db.patch(course._id, {
          teacherId: admin._id,
          updatedAt: now,
        });
      }
      if (courses.length > REASSIGN_BATCH_SIZE) {
        await ctx.scheduler.runAfter(0, internal.users.reassignCoursesBatch, {
          previousTeacherId: args.targetUserId,
          newTeacherId: admin._id,
        });
      }
    }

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
  returns: v.id("userProfiles"),
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
    const { faculty, group } = validateProfileFields({
      faculty: args.faculty,
      group: args.group,
      studyYear: args.studyYear,
      requireFaculty: true,
    });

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

export const createAccountByAdmin = mutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    role: roleValidator,
    faculty: v.optional(v.string()),
    group: v.optional(v.string()),
    studyYear: v.optional(v.number()),
    dateOfBirth: v.optional(v.number()),
  },
  returns: v.object({
    userId: v.string(),
    role: roleValidator,
  }),
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
    return await provisionUserWithProfile(ctx, args);
  },
});

// Wewnętrzna mutacja do zakładania kont przez CLI z profilem RBAC.
export const createUserWithProfile = internalMutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    role: v.optional(roleValidator),
    faculty: v.optional(v.string()),
    group: v.optional(v.string()),
    studyYear: v.optional(v.number()),
    dateOfBirth: v.optional(v.number()),
  },
  returns: v.object({
    userId: v.string(),
    role: roleValidator,
  }),
  handler: async (ctx, args) => {
    return await provisionUserWithProfile(ctx, args);
  },
});

// Kontrola spójności przed wdrożeniem: sprawdza konta Better Auth bez wiersza userProfiles.
export const findUsersWithoutProfile = internalQuery({
  args: {
    cursor: v.optional(v.union(v.string(), v.null())),
    limit: v.optional(v.number()),
  },
  returns: v.object({
    missing: v.array(
      v.object({
        userId: v.string(),
        email: v.string(),
        name: v.string(),
      }),
    ),
    isDone: v.boolean(),
    continueCursor: v.string(),
  }),
  handler: async (ctx, args) => {
    const numItems = Math.min(Math.max(args.limit ?? 100, 1), 200);
    const result = (await ctx.runQuery(components.betterAuth.adapter.findMany, {
      model: "user",
      paginationOpts: {
        numItems,
        cursor: args.cursor ?? null,
      },
    })) as {
      page: Array<{ _id: string; email?: string; name?: string }>;
      isDone: boolean;
      continueCursor: string;
    };

    const missing: Array<{ userId: string; email: string; name: string }> = [];
    for (const authUser of result.page) {
      const userId = String(authUser._id);
      const profile = await getProfileByUserId(ctx, userId);
      if (!profile) {
        missing.push({
          userId,
          email: authUser.email ?? "",
          name: authUser.name ?? "",
        });
      }
    }

    return {
      missing,
      isDone: result.isDone,
      continueCursor: result.continueCursor,
    };
  },
});
