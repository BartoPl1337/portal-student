import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";
import { getCurrentUser } from "./auth";

export async function getUserParticipations(ctx: QueryCtx, userId?: string) {
  const id = userId ?? (await getCurrentUser(ctx)).user._id;

  return ctx.db
    .query("courseParticipants")
    .withIndex("by_userId", (q) => q.eq("userId", id))
    .take(100);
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
  return row !== null;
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
