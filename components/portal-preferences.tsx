import { chip, primaryButton } from "./portal-styles";
import { cn } from "@/lib/utils";
import { Check, ImagePlus } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

const title =
  "mt-[19px] mb-[9px] flex justify-between text-[14px] font-semibold";
const choice =
  "group min-w-0 flex-1 flex-col justify-center gap-[7px] rounded-xl py-1 text-[12px] text-dim aria-pressed:font-[620] aria-pressed:text-white mobile:text-[11px]";
const sample =
  "grid place-items-center group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-accent";
const settingsButton = cn(
  chip,
  "px-3 py-[9px] text-[13px] mobile:px-[7px] mobile:text-[12px]",
);
const wallpapers = [
  "bg-[image:var(--night)] filter-(--filter)",
  "bg-[image:var(--silk)]",
  "bg-[radial-gradient(ellipse_at_0%_0%,var(--accent),transparent_75%),linear-gradient(var(--base),var(--base))]",
  "bg-[image:var(--custom)]",
];

const palettes = [
  ["Granat", "#afceff", "#0c1937", "none"],
  ["Jadeit", "#a0f1d8", "#071e21", "hue-rotate(-64deg) saturate(.88)"],
  ["Wiśnia", "#ffbed2", "#280f1d", "hue-rotate(114deg) saturate(.83)"],
  ["Bursztyn", "#ffd19b", "#271a11", "hue-rotate(170deg) saturate(.84)"],
  ["Srebro", "#e7edf4", "#151b22", "grayscale(.95)"],
];
const defaults = { wide: false, color: 1, wall: 0, opacity: 65, photo: "" };
const storageKey = "student-portal-glass-v1";
type Preferences = typeof defaults;

function readPreferences(): Preferences {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
  if (
    !saved ||
    typeof saved.wide !== "boolean" ||
    !Number.isInteger(saved.color) ||
    !palettes[saved.color] ||
    ![0, 1, 2, 3].includes(saved.wall) ||
    !Number.isInteger(saved.opacity) ||
    saved.opacity < 45 ||
    saved.opacity > 95 ||
    typeof saved.photo !== "string" ||
    ((saved.photo || saved.wall === 3) &&
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(saved.photo))
  )
    return defaults;
  return saved;
}

export function usePreferences() {
  const [prefs, setPrefs] = useState(defaults);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const sync = () => {
      try {
        setPrefs(readPreferences());
      } catch {
        setTemporary(true);
      }
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey) sync();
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
  const [, accent, base, filter] = palettes[prefs.color];
  const custom = `url("${prefs.photo}")`;
  const walls = [
    "var(--night)",
    "var(--silk)",
    "radial-gradient(ellipse at 2% 5%,var(--accent),transparent 48%),linear-gradient(var(--base),var(--base))",
    custom,
  ];
  const style = {
    "--accent": accent,
    "--base": base,
    "--custom": custom,
    "--filter":
      prefs.wall === 0 ? filter : prefs.wall === 1 ? "brightness(.67)" : "none",
    "--picture": walls[prefs.wall],
    "--density": `${prefs.opacity}%`,
  } as CSSProperties;
  return { prefs, style, temporary, change };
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
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error();
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      if (input.current)
        change({ photo: canvas.toDataURL("image/jpeg", 0.84), wall: 3 });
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
              {prefs.color === color && <Check />}
            </span>
            {name}
          </button>
        ))}
      </div>
      <h3 className={title}>Tapeta</h3>
      <div className="mb-2.5 flex items-center gap-3">
        {["Góry", "Jedwab", "Blask", "Własna"]
          .slice(0, prefs.photo ? 4 : 3)
          .map((name, wall) => (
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
                  wallpapers[wall],
                )}
              />
              {name}
            </button>
          ))}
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
              change({ photo: "", wall: prefs.wall === 3 ? 0 : prefs.wall })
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
