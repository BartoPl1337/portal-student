import {
  customWall,
  defaults,
  palettes,
  wallpapers,
} from "@/components/data/preferences";
import { useEffect, useState, type CSSProperties } from "react";

const storageKey = "student-portal-glass-v1";
type Preferences = typeof defaults;

function readPreferences(): Preferences {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
  if (
    !saved ||
    typeof saved.wide !== "boolean" ||
    !Number.isInteger(saved.color) ||
    !palettes[saved.color] ||
    !Number.isInteger(saved.wall) ||
    !wallpapers[saved.wall] ||
    !Number.isInteger(saved.opacity) ||
    saved.opacity < 45 ||
    saved.opacity > 95 ||
    typeof saved.photo !== "string" ||
    ((saved.photo || saved.wall === customWall) &&
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(saved.photo))
  )
    return defaults;
  return { ...saved, light: saved.light === true };
}

export function usePreferences() {
  const [prefs, setPrefs] = useState(defaults);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const sync = () => {
      try {
        setPrefs(readPreferences());
        setTemporary(false);
      } catch {
        setTemporary(true);
      }
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  function change(patch: Partial<Preferences>) {
    const updated = { ...prefs, ...patch };
    setPrefs(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  const [, accent, base, filter, lightAccent] = palettes[prefs.color];
  const wallpaper = wallpapers[prefs.wall];
  const style = {
    "--accent": prefs.light ? lightAccent : accent,
    "--base": prefs.light ? `color-mix(in srgb, ${accent} 12%, white)` : base,
    "--custom": `url("${prefs.photo}")`,
    "--filter": wallpaper.filter ?? filter,
    "--picture": wallpaper.image,
    "--density": `${prefs.opacity}%`,
  } as CSSProperties;
  return { prefs, style, temporary, change };
}
