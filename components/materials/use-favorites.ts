import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { usePortal } from "@/components/layout/portal-context";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("favorites-changed", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("favorites-changed", refresh);
  };
}

export function useFavorites() {
  const { user } = usePortal();
  const key = "student-favorites-v1:" + (user?.id ?? "guest");
  const saved = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const favorites = new Set(saved ? saved.split(",") : []);
  function toggle(id: string) {
    if (!favorites.delete(id)) favorites.add(id);
    try {
      localStorage.setItem(key, [...favorites].join(","));
      window.dispatchEvent(new Event("favorites-changed"));
    } catch {
      toast.error("Nie udało się zapisać ulubionych.");
    }
  }
  return { favorites, toggle };
}
