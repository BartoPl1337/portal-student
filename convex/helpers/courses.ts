import { QueryCtx } from "../_generated/server";
import { getCurrentUser } from "./auth";

export async function getUserParticipations(ctx: QueryCtx) {
  const { user } = await getCurrentUser(ctx);

  return ctx.db
    .query("courseParticipants")
    .withIndex("by_userId", (q) => q.eq("userId", user._id))
    .take(30);
}
