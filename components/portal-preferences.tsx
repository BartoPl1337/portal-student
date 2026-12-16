import { chip, primaryButton } from "./portal-styles";
import {
  customWall,
  defaultPreferences as defaults,
  getPreferenceStyle,
  palettes,
  parsePreferences,
  preferencesChangedEvent,
  preferencesCookieName,
  preferencesStorageKey as storageKey,
  serializePreferencesCookie,
  wallpapers,
  type Preferences,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { Check, ImagePlus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const title =
  "mt-[19px] mb-[9px] flex justify-between text-[14px] font-semibold";
const choice =
  "group min-w-0 flex-1 flex-col justify-center gap-[7px] rounded-xl py-1 text-[12px] text-dim aria-pressed:font-[620] aria-pressed:text-ink mobile:text-[11px]";
const sample =
  "grid place-items-center group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-accent";
const settingsButton = cn(
  chip,
  "px-3 py-[9px] text-[13px] mobile:px-[7px] mobile:text-[12px]",
);
function writePreferenceCookie(prefs: Preferences) {
  document.cookie = `${preferencesCookieName}=${serializePreferencesCookie(prefs)}; path=/; max-age=31536000; SameSite=Lax`;
}

export function usePreferences(initialPreferences: Preferences = defaults) {
  const [prefs, setPrefs] = useState<Preferences>(initialPreferences);
  const [temporary, setTemporary] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored !== null) {
          const parsed = parsePreferences(stored);
          setPrefs(parsed);
          writePreferenceCookie(parsed);
        }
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

  const change = useCallback((patch: Partial<Preferences>) => {
    setPrefs((current) => {
      const updated = { ...current, ...patch };
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
        writePreferenceCookie(updated);
        window.dispatchEvent(new Event(preferencesChangedEvent));
        setTemporary(false);
      } catch {
        setTemporary(true);
      }
      return updated;
    });
  }, []);

  const style = getPreferenceStyle(prefs);
  return { prefs, style, temporary, change };
}

async function resizeWallpaper(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error();
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    bitmap.close();
  }
}

export function PreferencesPanel({
  prefs,
  change,
  temporary,
  close,
}: ReturnType<typeof usePreferences> & { close: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false);
  async function upload(file: File) {
    try {
      const photo = await resizeWallpaper(file);
      if (!input.current) return;
      change({ photo, wall: customWall });
      setError(false);
    } catch {
      setError(true);
    }
  }
  return (
    <>
      <h3 className={title}>Kolor akcentu</h3>
      <div className="flex items-center gap-2">
        {palettes.map(([name, accent, base], color) => (
          <button
            key={name}
            className={choice}
            aria-pressed={prefs.color === color}
            onClick={() => change({ color })}
          >
            <span
              className={cn(sample, "size-[35px] rounded-full")}
              style={{
                background: `linear-gradient(145deg,${accent},${base})`,
              }}
            >
              {prefs.color === color && <Check className="text-white" />}
            </span>
            {name}
          </button>
        ))}
      </div>
      <h3 className={title}>Tapeta</h3>
      <div className="mb-2.5 flex items-center gap-3">
        {wallpapers.map(({ name, preview }, wall) => {
          if (wall === customWall && !prefs.photo) return null;
          return (
            <button
              key={name}
              className={choice}
              aria-pressed={prefs.wall === wall}
              onClick={() => change({ wall })}
            >
              <span
                className={cn(
                  sample,
                  "h-[50px] w-full rounded-[10px] bg-cover bg-center",
                  preview,
                )}
              />
              {name}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2.5">
        <button
          className={settingsButton}
          onClick={() => input.current?.click()}
        >
          <ImagePlus />
          Wybierz zdjęcie
        </button>
        {prefs.photo && (
          <button
            className={settingsButton}
            onClick={() =>
              change({
                photo: "",
                wall: prefs.wall === customWall ? defaults.wall : prefs.wall,
              })
            }
          >
            Usuń zdjęcie
          </button>
        )}
      </div>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />
      <small className="mt-2 text-[12px]" role="status">
        {error
          ? "Nie udało się odczytać obrazu."
          : "Zdjęcie pozostaje na tym urządzeniu."}
      </small>
      <h3 className={title}>
        <label className="min-w-0 flex-1" htmlFor="opacity">
          Przezroczystość szkła
        </label>
        <output className="text-accent">{100 - prefs.opacity}%</output>
      </h3>
      <input
        id="opacity"
        className="w-full cursor-pointer rounded-xl border border-rule bg-hover accent-accent"
        type="range"
        min={5}
        max={55}
        value={100 - prefs.opacity}
        onChange={(event) =>
          change({ opacity: 100 - event.target.valueAsNumber })
        }
      />
      <div className="mobile:hidden">
        <h3 className={title}>Menu boczne</h3>
        <div className="flex items-center gap-2 rounded-[22px] bg-[#0002] p-1">
          {["Same ikony", "Ikony i nazwy"].map((name, index) => (
            <button
              key={name}
              className="flex-1 justify-center rounded-full py-2 text-[13px] aria-pressed:bg-active aria-pressed:text-accent"
              aria-pressed={prefs.wide === Boolean(index)}
              onClick={() => change({ wide: Boolean(index) })}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-[21px] flex items-center justify-between gap-2 border-t border-rule pt-4">
        <button className={settingsButton} onClick={() => change(defaults)}>
          Przywróć domyślne
        </button>
        <button className={primaryButton} onClick={close}>
          Gotowe
        </button>
      </div>
      <small className="mt-2 text-[12px]" role="status">
        {temporary
          ? "Zmiany tylko na tę sesję."
          : "Ustawienia zapisują się automatycznie."}
      </small>
    </>
  );
}
