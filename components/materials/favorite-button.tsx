import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { iconButton, primaryButton } from "@/components/shared/portal-styles";
import { useFavorites } from "./use-favorites";
import { Materials } from "../courses/types";

export function FavoriteButton({
  file,
  full = false,
}: {
  file: Materials;
  full?: boolean;
}) {
  const { favorites, toggle } = useFavorites();
  const active = favorites.has(file._id);
  const label = active ? "Usuń z ulubionych" : "Dodaj do ulubionych";
  return (
    <button
      className={
        full
          ? primaryButton
          : cn(iconButton, "size-11", active ? "text-accent" : "text-dim")
      }
      title={label}
      aria-label={full ? label : `${label} – ${file.title}`}
      onClick={() => toggle(file._id)}
    >
      <Star className={active ? "fill-current" : undefined} />
      {full && label}
    </button>
  );
}
