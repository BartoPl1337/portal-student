import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { MaterialRow } from "./material-row";

export function FavoriteMaterials() {
  const { isAuthenticated } = useConvexAuth();
  const materials = useQuery(
    api.favorites.getFavoriteMaterials,
    isAuthenticated ? {} : "skip",
  );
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
