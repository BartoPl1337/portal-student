import { ConvexError, v } from "convex/values";
import { components } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";

export type AuthCtx = QueryCtx | MutationCtx;
export type UserRole = Doc<"userProfiles">["role"];

export const roleValidator = v.union(
  v.literal("student"),
  v.literal("teacher"),
  v.literal("admin"),
);

export const authUserSummaryValidator = v.object({
  _id: v.string(),
  name: v.string(),
  email: v.string(),
  image: v.union(v.string(), v.null()),
});

export type AuthUserSummary = {
  _id: string;
  name: string;
  email: string;
  image: string | null;
};

const SAFE_LEGACY_MATERIAL_PATH = /^\/materials\/[A-Za-z0-9._-]+$/;

export function sanitizeLegacyFileUrl(fileUrl?: string): string | null {
  if (!fileUrl) return null;
  if (fileUrl.includes("..") || !SAFE_LEGACY_MATERIAL_PATH.test(fileUrl)) {
    return null;
  }
  return fileUrl;
}

export function canManageCourse(
  course: Pick<Doc<"courses">, "teacherId">,
  userId: string,
  role: UserRole,
): boolean {
  return (
    role === "admin" || (role === "teacher" && course.teacherId === userId)
  );
}

export async function getOptionalAuthUser(
  ctx: AuthCtx,
): Promise<AuthUserSummary | null> {
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user) return null;
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    image: user.image ?? null,
  };
}

export async function requireAuth(ctx: AuthCtx): Promise<AuthUserSummary> {
  const user = await getOptionalAuthUser(ctx);
  if (!user) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "Wymagane zalogowanie.",
    });
  }
  return user;
}

export async function getProfileByUserId(
  ctx: AuthCtx,
  userId: string,
): Promise<Doc<"userProfiles"> | null> {
  return await ctx.db
    .query("userProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .first();
}

export async function requireProfile(ctx: AuthCtx): Promise<{
  user: AuthUserSummary;
  profile: Doc<"userProfiles">;
  role: UserRole;
}> {
  const user = await requireAuth(ctx);
  const profile = await getProfileByUserId(ctx, user._id);
  if (!profile) {
    throw new ConvexError({
      code: "PROFILE_NOT_FOUND",
      message:
        "Brak profilu użytkownika w bazie. Skontaktuj się z administratorem.",
    });
  }
  return { user, profile, role: profile.role };
}

export async function requireRole(
  ctx: AuthCtx,
  allowedRoles: readonly UserRole[],
): Promise<{
  user: AuthUserSummary;
  role: UserRole;
  profile: Doc<"userProfiles">;
}> {
  const { user, profile, role } = await requireProfile(ctx);
  if (!allowedRoles.includes(role)) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Brak uprawnień do wykonania tej operacji.",
    });
  }
  return { user, role, profile };
}

export function requireOwner<T extends Record<string, unknown>>(
  doc: T | null,
  userId: string,
  ownerField: keyof T,
  role?: UserRole,
  allowAdmin = true,
): T {
  if (!doc) {
    throw new ConvexError({
      code: "NOT_FOUND",
      message: "Nie znaleziono zasobu.",
    });
  }
  const ownerId = doc[ownerField];
  if (ownerId !== userId && !(allowAdmin && role === "admin")) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Brak dostępu do tego zasobu.",
    });
  }
  return doc;
}

export async function getAccessibleCourseIds(
  ctx: AuthCtx,
  userId: string,
  role: UserRole,
): Promise<Set<Id<"courses">>> {
  const ids = new Set<Id<"courses">>();
  if (role === "admin") {
    for await (const course of ctx.db.query("courses")) {
      ids.add(course._id);
    }
    return ids;
  }

  for await (const row of ctx.db
    .query("courseParticipants")
    .withIndex("by_userId", (q) => q.eq("userId", userId))) {
    ids.add(row.courseId);
  }

  if (role === "teacher") {
    for await (const course of ctx.db
      .query("courses")
      .withIndex("by_teacherId", (q) => q.eq("teacherId", userId))) {
      ids.add(course._id);
    }
  }
  return ids;
}

export async function hasCourseAccess(
  ctx: AuthCtx,
  courseId: Id<"courses">,
  userId: string,
  role: UserRole,
  course?: Doc<"courses"> | null,
): Promise<boolean> {
  const targetCourse = course === undefined ? await ctx.db.get(courseId) : course;
  if (!targetCourse) return false;
  if (canManageCourse(targetCourse, userId, role)) return true;
  const enrollment = await ctx.db
    .query("courseParticipants")
    .withIndex("by_courseId_and_userId", (q) =>
      q.eq("courseId", courseId).eq("userId", userId),
    )
    .first();
  return Boolean(enrollment);
}

export async function requireCourseMember(
  ctx: AuthCtx,
  courseId: Id<"courses">,
): Promise<{
  user: AuthUserSummary;
  role: UserRole;
  profile: Doc<"userProfiles">;
  course: Doc<"courses">;
}> {
  const { user, profile, role } = await requireProfile(ctx);
  const course = await ctx.db.get(courseId);
  if (!course) {
    throw new ConvexError({
      code: "NOT_FOUND",
      message: "Nie znaleziono przedmiotu.",
    });
  }
  if (canManageCourse(course, user._id, role)) {
    return { user, role, profile, course };
  }
  const enrollment = await ctx.db
    .query("courseParticipants")
    .withIndex("by_courseId_and_userId", (q) =>
      q.eq("courseId", courseId).eq("userId", user._id),
    )
    .first();
  if (!enrollment) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Nie jesteś zapisany do tego przedmiotu.",
    });
  }
  return { user, role, profile, course };
}

export async function requireCourseManager(
  ctx: AuthCtx,
  courseId: Id<"courses">,
): Promise<{
  user: AuthUserSummary;
  role: UserRole;
  profile: Doc<"userProfiles">;
  course: Doc<"courses">;
}> {
  const { user, role, profile } = await requireRole(ctx, ["teacher", "admin"]);
  const course = await ctx.db.get(courseId);
  if (!course) {
    throw new ConvexError({
      code: "NOT_FOUND",
      message: "Nie znaleziono przedmiotu.",
    });
  }
  if (!canManageCourse(course, user._id, role)) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Tylko prowadzący tego przedmiotu może wprowadzać zmiany.",
    });
  }
  return { user, role, profile, course };
}

export async function requireConversationMember(
  ctx: AuthCtx,
  conversationId: Id<"conversations">,
): Promise<{
  user: AuthUserSummary;
  role: UserRole;
  profile: Doc<"userProfiles">;
  membership: Doc<"conversationMembers">;
}> {
  const { user, role, profile } = await requireProfile(ctx);
  const membership = await ctx.db
    .query("conversationMembers")
    .withIndex("by_conversationId_and_userId", (q) =>
      q.eq("conversationId", conversationId).eq("userId", user._id),
    )
    .first();
  if (!membership) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Brak dostępu do tej rozmowy.",
    });
  }
  return { user, role, profile, membership };
}

export async function getAuthUserById(
  ctx: AuthCtx,
  userId: string,
): Promise<{ id: string; name: string; email: string } | null> {
  const doc = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
    model: "user",
    where: [{ field: "_id", value: userId }],
  })) as { _id: string; name?: string; email?: string } | null;
  if (!doc) return null;
  return {
    id: String(doc._id),
    name: doc.name ?? "Użytkownik",
    email: doc.email ?? "",
  };
}

export async function getAuthUserSummaryMap(
  ctx: AuthCtx,
  userIds: Iterable<string>,
): Promise<Map<string, { id: string; name: string; email: string }>> {
  const uniqueIds = Array.from(new Set(userIds)).filter(Boolean);
  const map = new Map<string, { id: string; name: string; email: string }>();
  if (!uniqueIds.length) return map;

  const results = await Promise.all(
    uniqueIds.map(async (id) => ({
      id,
      doc: await getAuthUserById(ctx, id),
    })),
  );

  for (const { id, doc } of results) {
    if (doc) {
      map.set(id, doc);
    }
  }
  return map;
}
