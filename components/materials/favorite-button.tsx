import { Button } from "@/components/ui/button";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFavorites } from "./use-favorites";
import { Materials } from "../courses/types";

export function FavoriteButton({
  file,
  full = false,
}: {
  file: Materials;
  full?: boolean;
}) {
  const { favorites, toggle, ready } = useFavorites();
  const active = favorites.has(file._id);
  const label = active ? "Usuń z ulubionych" : "Dodaj do ulubionych";
  return (
    <Button
      variant={full ? "primary" : "icon-round"}
      className={
        full ? undefined : cn("size-11", active ? "text-accent" : "text-dim")
      }
      title={label}
      aria-label={full ? label : `${label} – ${file.title}`}
      disabled={!ready}
      onClick={() => toggle(file._id)}
    >
      <Star className={active ? "fill-current" : undefined} />
      {full && label}
    </Button>
  );
}
