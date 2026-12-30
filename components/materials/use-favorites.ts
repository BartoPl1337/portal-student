import {
  useConvexAuth,
  useMutation,
  useQuery_experimental as useQuery,
} from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export function useFavorites() {
  const { isAuthenticated } = useConvexAuth();
  // Also used in dialogs outside the page error boundary, so it must not throw.
  const saved = useQuery({
    query: api.favorites.getFavoriteIds,
    args: isAuthenticated ? {} : "skip",
  });
  const setFavorite = useMutation(
    api.favorites.setFavorite,
  ).withOptimisticUpdate((store, { resourceId, favorite }) => {
    const ids = store.getQuery(api.favorites.getFavoriteIds, {});
    if (!ids) return;
    const others = ids.filter((id) => id !== resourceId);
    store.setQuery(
      api.favorites.getFavoriteIds,
      {},
      favorite ? [resourceId, ...others] : others,
    );
  });
  const favorites = new Set(saved.status === "success" ? saved.data : []);
  async function toggle(resourceId: Id<"courseResources">) {
    try {
      await setFavorite({ resourceId, favorite: !favorites.has(resourceId) });
    } catch (error) {
      toast.error(
        error instanceof ConvexError
          ? error.data
          : "Nie udało się zapisać ulubionych.",
      );
    }
  }
  return { favorites, toggle, ready: saved.status === "success" };
}
