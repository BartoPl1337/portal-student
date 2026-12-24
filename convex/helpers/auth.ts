import { ConvexError } from "convex/values";
import { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";

export async function getCurrentUser(ctx: QueryCtx | MutationCtx) {
  const user = await authComponent.getAuthUser(ctx);
  const profile = await ctx.db
    .query("userProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", user._id))
    .unique();
   if(!profile){
    throw new ConvexError("Nie zanleziono profilu");
   }
   return {user, profile};
}
