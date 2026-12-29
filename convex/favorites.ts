import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { getCurrentUser } from "./helpers/auth";
import { getUserNames, isParticipant } from "./helpers/courses";

const limit = 200;

function getFavorites(ctx: QueryCtx, userId: string) {
  return ctx.db
    .query("favoriteResources")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .order("desc")
    .take(limit);
}

export const getFavoriteIds = query({
  args: {},
  returns: v.array(v.id("courseResources")),
  handler: async (ctx) => {
    const { user } = await getCurrentUser(ctx);
    const favorites = await getFavorites(ctx, user._id);
    return favorites.map(({ resourceId }) => resourceId);
  },
});

export const getFavoriteMaterials = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUser(ctx);
    const favorites = await getFavorites(ctx, user._id);
    const found = await Promise.all(
      favorites.map(({ resourceId }) =>
        ctx.db.get("courseResources", resourceId),
      ),
    );
    const materials = found.filter((material) => material !== null);
    const courseIds = [...new Set(materials.map(({ courseId }) => courseId))];
    const access = new Map(
      await Promise.all(
        courseIds.map(
          async (id) => [id, await isParticipant(ctx, id, user._id)] as const,
        ),
      ),
    );
    // A favorite can outlive the enrollment, so check access on every read.
    const visible = materials.filter(({ courseId }) => access.get(courseId));
    const names = await getUserNames(
      ctx,
      visible.map((material) => material.uploadedBy),
    );
    return visible.map((material) => ({
      ...material,
      uploadedByName: names.get(material.uploadedBy),
    }));
  },
});

export const setFavorite = mutation({
  args: { resourceId: v.id("courseResources"), favorite: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { resourceId, favorite }) => {
    const { user } = await getCurrentUser(ctx);
    const existing = await ctx.db
      .query("favoriteResources")
      .withIndex("by_userId_and_resourceId", (q) =>
        q.eq("userId", user._id).eq("resourceId", resourceId),
      )
      .first();
    if (!favorite) {
      if (existing) await ctx.db.delete("favoriteResources", existing._id);
      return null;
    }
    if (existing) return null;
    const material = await ctx.db.get("courseResources", resourceId);
    if (!material || !(await isParticipant(ctx, material.courseId, user._id)))
      throw new ConvexError("Brak dostępu do materiału.");
    if ((await getFavorites(ctx, user._id)).length >= limit)
      throw new ConvexError(`Możesz mieć najwyżej ${limit} ulubionych.`);
    await ctx.db.insert("favoriteResources", { userId: user._id, resourceId });
    return null;
  },
});
