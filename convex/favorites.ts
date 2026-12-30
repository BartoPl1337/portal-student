import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { getCurrentUser } from "./helpers/auth";
import {
  isParticipant,
  materialWithUploader,
  withUploaderNames,
} from "./helpers/courses";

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

async function accessibleFiles(
  ctx: QueryCtx,
  userId: string,
  favorites: Doc<"favoriteResources">[],
) {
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
        async (id) => [id, await isParticipant(ctx, id, userId)] as const,
      ),
    ),
  );
  // A favorite can outlive the enrollment, so check access on every read.
  return materials.filter(({ courseId }) => access.get(courseId));
}

export const getFavoriteMaterials = query({
  args: {},
  returns: v.array(materialWithUploader),
  handler: async (ctx) => {
    const { user } = await getCurrentUser(ctx);
    const favorites = await getFavorites(ctx, user._id);
    return withUploaderNames(
      ctx,
      await accessibleFiles(ctx, user._id, favorites),
    );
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
    const material = await ctx.db.get("courseResources", resourceId);
    if (!material || !(await isParticipant(ctx, material.courseId, user._id)))
      throw new ConvexError("Brak dostępu do materiału.");
    if (existing) return null;

    // Reclaim stale entries only when they would block a new favorite.
    const favorites = await getFavorites(ctx, user._id);
    if (favorites.length === limit) {
      const visible = await accessibleFiles(ctx, user._id, favorites);
      if (visible.length === limit)
        throw new ConvexError(`Możesz mieć najwyżej ${limit} ulubionych.`);
      const ids = new Set(visible.map((file) => file._id));
      for (const row of favorites) {
        if (!ids.has(row.resourceId))
          await ctx.db.delete("favoriteResources", row._id);
      }
    }
    await ctx.db.insert("favoriteResources", { userId: user._id, resourceId });
    return null;
  },
});
