import { useState } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { MaterialRow } from "./material-row";
import { useFavorites } from "./use-favorites";

export function FavoriteMaterials() {
  const { isAuthenticated } = useConvexAuth();
  const { favorites } = useFavorites();
  // Same limit as in getMaterialsByIds. The most recently starred stay visible.
  const ids = [...favorites].slice(-200);
  const loaded = useQuery(
    api.courses.getMaterialsByIds,
    isAuthenticated ? { ids } : "skip",
  );
  // Changing a star changes the query, so keep the last list while it reloads.
  const [latest, setLatest] = useState(loaded);
  if (loaded && loaded !== latest) setLatest(loaded);
  const materials = (loaded ?? latest)?.filter(({ _id }) => favorites.has(_id));
  if (materials === undefined)
    return <p className="py-3 text-dim">Ładowanie materiałów…</p>;
  if (!materials.length)
    return (
      <p role="status" className="py-3 text-dim">
        Zaznacz gwiazdką materiał w pokoju, a pojawi się tutaj.
      </p>
    );
  return (
    <ul>
      {materials.map((material) => (
        <MaterialRow key={material._id} material={material} compact={false} />
      ))}
    </ul>
  );
}
