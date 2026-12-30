import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";
import { getCurrentUser } from "./auth";
import schema from "../schema";

// Bound fan-out for the calendar, search and room overview.
const enrollmentLimit = 200;

export async function getUserCourses(ctx: QueryCtx, userId: string) {
  const rows = await ctx.db
    .query("courseParticipants")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .take(enrollmentLimit + 1);
  const ids = new Set(rows.slice(0, enrollmentLimit).map((p) => p.courseId));
  // An enrollment can outlive its course.
  const courses = await Promise.all(
    [...ids].map((id) => ctx.db.get("courses", id)),
  );
  return {
    courses: courses.filter((course) => course !== null),
    truncated: rows.length > enrollmentLimit,
  };
}

export async function isParticipant(
  ctx: QueryCtx,
  courseId: Id<"courses">,
  userId: string,
) {
  const row = await ctx.db
    .query("courseParticipants")
    .withIndex("by_courseId_and_userId", (q) =>
      q.eq("courseId", courseId).eq("userId", userId),
    )
    .first();
  return row !== null && (await ctx.db.get("courses", courseId)) !== null;
}

export async function requireParticipant(
  ctx: QueryCtx,
  courseId: Id<"courses">,
) {
  const { user } = await getCurrentUser(ctx);
  if (!(await isParticipant(ctx, courseId, user._id)))
    throw new ConvexError("Brak dostępu do kursu.");
  return user;
}

export async function getUserNames(ctx: QueryCtx, userIds: string[]) {
  return new Map(
    await Promise.all(
      [...new Set(userIds)].map(async (id) => {
        const user = await authComponent.getAnyUserById(ctx, id);
        return [id, user?.name ?? "Nieznany prowadzący"] as const;
      }),
    ),
  );
}

export const materialWithUploader = schema
  .doc("courseResources")
  .extend({ uploadedByName: v.string() });

export async function withUploaderNames(
  ctx: QueryCtx,
  files: Doc<"courseResources">[],
) {
  const names = await getUserNames(
    ctx,
    files.map((file) => file.uploadedBy),
  );
  return files.map((file) => ({
    ...file,
    uploadedByName: names.get(file.uploadedBy) ?? "Nieznany prowadzący",
  }));
}
