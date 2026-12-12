import { Check, ImagePlus } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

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
      <h3>Kolor akcentu</h3>
      <div className="choices">
        {palettes.map(([name, accent, base], color) => (
          <button
            key={name}
            aria-pressed={prefs.color === color}
            onClick={() => change({ color })}
          >
            <span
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
      <h3>Tapeta</h3>
      <div className="choices walls">
        {["Góry", "Jedwab", "Blask", "Własna"]
          .slice(0, prefs.photo ? 4 : 3)
          .map((name, wall) => (
            <button
              key={name}
              aria-pressed={prefs.wall === wall}
              onClick={() => change({ wall })}
            >
              <span />
              {name}
            </button>
          ))}
      </div>
      <div className="line">
        <button className="chip" onClick={() => input.current?.click()}>
          <ImagePlus />
          Wybierz zdjęcie
        </button>
        {prefs.photo && (
          <button
            className="chip"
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
      <small role="status">
        {error
          ? "Nie udało się odczytać obrazu."
          : "Zdjęcie pozostaje na tym urządzeniu."}
      </small>
      <h3>
        <label htmlFor="opacity">Przezroczystość szkła</label>
        <output>{100 - prefs.opacity}%</output>
      </h3>
      <input
        id="opacity"
        type="range"
        min={5}
        max={55}
        value={100 - prefs.opacity}
        onChange={(event) =>
          change({ opacity: 100 - event.target.valueAsNumber })
        }
      />
      <div className="desktop">
        <h3>Menu boczne</h3>
        <div className="modes">
          {["Same ikony", "Ikony i nazwy"].map((name, index) => (
            <button
              key={name}
              aria-pressed={prefs.wide === Boolean(index)}
              onClick={() => change({ wide: Boolean(index) })}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="settingsFoot">
        <button className="chip" onClick={() => change(defaults)}>
          Przywróć domyślne
        </button>
        <button className="pill" onClick={close}>
          Gotowe
        </button>
      </div>
      <small role="status">
        {temporary
          ? "Zmiany tylko na tę sesję."
          : "Ustawienia zapisują się automatycznie."}
      </small>
    </>
  );
}
