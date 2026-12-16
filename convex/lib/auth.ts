import { ConvexError } from "convex/values";
import { components } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";

export type AuthCtx = QueryCtx | MutationCtx;
export type UserRole = Doc<"userProfiles">["role"];

export type AuthUserSummary = {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
};

export const DEFAULT_FACULTY = "Wydział Matematyki i Informatyki";
export const DEFAULT_GROUP = "Grupa 2";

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
}> {
  const user = await requireAuth(ctx);
  const profile = await getProfileByUserId(ctx, user._id);
  if (!profile) {
    throw new ConvexError({
      code: "PROFILE_NOT_FOUND",
      message: "Brak profilu użytkownika w bazie.",
    });
  }
  return { user, profile };
}

export async function getEffectiveRole(
  ctx: AuthCtx,
  userId: string,
): Promise<UserRole> {
  const profile = await getProfileByUserId(ctx, userId);
  return profile?.role ?? "student";
}

export async function requireRole(
  ctx: AuthCtx,
  allowedRoles: readonly UserRole[],
): Promise<{
  user: AuthUserSummary;
  role: UserRole;
  profile: Doc<"userProfiles"> | null;
}> {
  const user = await requireAuth(ctx);
  const profile = await getProfileByUserId(ctx, user._id);
  const role: UserRole = profile?.role ?? "student";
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
  if (role === "admin") {
    const allCourses = await ctx.db.query("courses").take(200);
    return new Set(allCourses.map((course) => course._id));
  }
  const [participations, taught] = await Promise.all([
    ctx.db
      .query("courseParticipants")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .take(200),
    ctx.db
      .query("courses")
      .withIndex("by_teacherId", (q) => q.eq("teacherId", userId))
      .take(200),
  ]);
  const ids = new Set<Id<"courses">>();
  for (const row of participations) ids.add(row.courseId);
  for (const course of taught) ids.add(course._id);
  return ids;
}

export async function requireCourseMember(
  ctx: AuthCtx,
  courseId: Id<"courses">,
): Promise<{
  user: AuthUserSummary;
  role: UserRole;
  course: Doc<"courses">;
}> {
  const user = await requireAuth(ctx);
  const role = await getEffectiveRole(ctx, user._id);
  const course = await ctx.db.get(courseId);
  if (!course) {
    throw new ConvexError({
      code: "NOT_FOUND",
      message: "Nie znaleziono przedmiotu.",
    });
  }
  if (role === "admin" || course.teacherId === user._id) {
    return { user, role, course };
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
  return { user, role, course };
}

export async function requireCourseManager(
  ctx: AuthCtx,
  courseId: Id<"courses">,
): Promise<{
  user: AuthUserSummary;
  role: UserRole;
  course: Doc<"courses">;
}> {
  const { user, role } = await requireRole(ctx, ["teacher", "admin"]);
  const course = await ctx.db.get(courseId);
  if (!course) {
    throw new ConvexError({
      code: "NOT_FOUND",
      message: "Nie znaleziono przedmiotu.",
    });
  }
  if (role !== "admin" && course.teacherId !== user._id) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Tylko prowadzący tego przedmiotu może wprowadzać zmiany.",
    });
  }
  return { user, role, course };
}

export async function requireConversationMember(
  ctx: AuthCtx,
  conversationId: Id<"conversations">,
): Promise<{
  user: AuthUserSummary;
  membership: Doc<"conversationMembers">;
}> {
  const user = await requireAuth(ctx);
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
  return { user, membership };
}

export async function getAuthUserSummaryMap(
  ctx: AuthCtx,
  userIds: Iterable<string>,
): Promise<Map<string, { id: string; name: string; email: string }>> {
  const uniqueIds = Array.from(new Set(userIds)).filter(Boolean);
  const map = new Map<string, { id: string; name: string; email: string }>();
  if (!uniqueIds.length) return map;

  const results = await Promise.all(
    uniqueIds.map(async (id) => {
      const doc = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
        model: "user",
        where: [{ field: "_id", value: id }],
      })) as { _id: string; name?: string; email?: string } | null;
      return { id, doc };
    }),
  );

  for (const { id, doc } of results) {
    if (doc) {
      map.set(id, {
        id: String(doc._id),
        name: doc.name ?? "Użytkownik",
        email: doc.email ?? "",
      });
    }
  }
  return map;
}
