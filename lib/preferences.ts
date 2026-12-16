import type { CSSProperties } from "react";

// Indeksy tapet są zapisywane w localStorage.
export const wallpapers = [
  {
    name: "Góry",
    image: "var(--night)",
    preview: "bg-[image:var(--night)] filter-(--filter)",
  },
  {
    name: "Jedwab",
    image: "var(--silk)",
    preview: "bg-[image:var(--silk)]",
    filter: "brightness(.67)",
  },
  {
    name: "Blask",
    image:
      "radial-gradient(ellipse at 2% 5%,var(--accent),transparent 48%),linear-gradient(var(--base),var(--base))",
    preview:
      "bg-[radial-gradient(ellipse_at_0%_0%,var(--accent),transparent_75%),linear-gradient(var(--base),var(--base))]",
    filter: "none",
  },
  {
    name: "Własna",
    image: "var(--custom)",
    preview: "bg-[image:var(--custom)]",
    filter: "none",
  },
] as const;

export const customWall = 3;

export const palettes = [
  ["Granat", "#afceff", "#0c1937", "none", "#154484"],
  [
    "Jadeit",
    "#a0f1d8",
    "#071e21",
    "hue-rotate(-64deg) saturate(.88)",
    "#005748",
  ],
  [
    "Wiśnia",
    "#ffbed2",
    "#280f1d",
    "hue-rotate(114deg) saturate(.83)",
    "#872449",
  ],
  [
    "Bursztyn",
    "#ffd19b",
    "#271a11",
    "hue-rotate(170deg) saturate(.84)",
    "#794007",
  ],
  ["Srebro", "#e7edf4", "#151b22", "grayscale(.95)", "#354458"],
] as const;

export const defaultPreferences = {
  light: false,
  wide: false,
  color: 1,
  wall: 0,
  opacity: 65,
  photo: "",
};

export const preferencesStorageKey = "student-portal-glass-v1";
export const preferencesCookieName = "student-portal-prefs";
export const preferencesChangedEvent = "portal-preferences-changed";
export type Preferences = typeof defaultPreferences;

export function parsePreferences(raw: string | null | undefined): Preferences {
  let saved: unknown;
  try {
    saved = JSON.parse(raw || "null");
  } catch {
    return defaultPreferences;
  }

  if (!saved || typeof saved !== "object") return defaultPreferences;
  const candidate = saved as Record<string, unknown>;

  if (
    typeof candidate.wide !== "boolean" ||
    typeof candidate.color !== "number" ||
    !Number.isInteger(candidate.color) ||
    !palettes[candidate.color] ||
    typeof candidate.wall !== "number" ||
    !Number.isInteger(candidate.wall) ||
    !wallpapers[candidate.wall] ||
    typeof candidate.opacity !== "number" ||
    !Number.isInteger(candidate.opacity) ||
    candidate.opacity < 45 ||
    candidate.opacity > 95 ||
    typeof candidate.photo !== "string" ||
    ((candidate.photo || candidate.wall === customWall) &&
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(candidate.photo))
  ) {
    return defaultPreferences;
  }

  return {
    light: candidate.light === true,
    wide: candidate.wide,
    color: candidate.color,
    wall: candidate.wall,
    opacity: candidate.opacity,
    photo: candidate.photo,
  };
}

// Lekki zapis do ciasteczka SSR (bez obrazu base64), aby uniknąć FOUC przy ładowaniu.
export function serializePreferencesCookie(prefs: Preferences): string {
  const payload = {
    light: prefs.light,
    wide: prefs.wide,
    color: prefs.color,
    wall: prefs.wall === customWall ? defaultPreferences.wall : prefs.wall,
    opacity: prefs.opacity,
    photo: "",
  };
  return encodeURIComponent(JSON.stringify(payload));
}

export function parsePreferencesCookie(
  rawCookieValue: string | null | undefined,
): Preferences {
  if (!rawCookieValue) return defaultPreferences;
  try {
    return parsePreferences(decodeURIComponent(rawCookieValue));
  } catch {
    return defaultPreferences;
  }
}

export function getPreferenceStyle(prefs: Preferences): CSSProperties {
  const [, accent, base, filter, lightAccent] = palettes[prefs.color];
  const wallpaper = wallpapers[prefs.wall];
  const wallFilter = "filter" in wallpaper ? wallpaper.filter : undefined;
  return {
    "--accent": prefs.light ? lightAccent : accent,
    "--base": prefs.light ? `color-mix(in srgb, ${accent} 12%, white)` : base,
    "--custom": `url("${prefs.photo}")`,
    "--filter": wallFilter ?? filter,
    "--picture": wallpaper.image,
    "--density": `${prefs.opacity}%`,
  } as CSSProperties;
}
