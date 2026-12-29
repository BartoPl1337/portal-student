import { QueryCtx } from "../_generated/server";
import { getCurrentUser } from "./auth";

export async function getUserParticipations(ctx: QueryCtx, userId?: string) {
  const id = userId ?? (await getCurrentUser(ctx)).user._id;

  return ctx.db
    .query("courseParticipants")
    .withIndex("by_userId", (q) => q.eq("userId", id))
    .take(100);
}
