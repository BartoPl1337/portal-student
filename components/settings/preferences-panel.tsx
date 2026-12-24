import { defaults, palettes } from "@/components/data/preferences";
import { primaryButton } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { title, choice, sample, settingsButton } from "./preference-styles";
import { type usePreferences } from "./use-preferences";
import { WallpaperPicker } from "./wallpaper-picker";

export function PreferencesPanel({
  prefs,
  change,
  temporary,
  close,
}: ReturnType<typeof usePreferences> & { close: () => void }) {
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
      <WallpaperPicker prefs={prefs} change={change} />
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
