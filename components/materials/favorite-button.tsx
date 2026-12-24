import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { iconButton, primaryButton } from "@/components/shared/portal-styles";
import { type Room } from "./types";
import { useFavorites } from "./use-favorites";

export function FavoriteButton({
  file,
  full = false,
}: {
  file: Room["files"][number];
  full?: boolean;
}) {
  const { favorites, toggle } = useFavorites();
  const active = favorites.has(file.id);
  const label = active ? "Usuń z ulubionych" : "Dodaj do ulubionych";
  return (
    <button
      className={
        full
          ? primaryButton
          : cn(iconButton, "size-11", active ? "text-accent" : "text-dim")
      }
      title={label}
      aria-label={full ? label : `${label} – ${file.name}`}
      onClick={() => toggle(file.id)}
    >
      <Star className={active ? "fill-current" : undefined} />
      {full && label}
    </button>
  );
}
