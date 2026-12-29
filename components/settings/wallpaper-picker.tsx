import { Button } from "@/components/ui/button";
import {
  customWall,
  defaults,
  wallpapers,
} from "@/components/data/preferences";
import { cn } from "@/lib/utils";
import { ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import { title, sample } from "./preference-styles";
import { type usePreferences } from "./use-preferences";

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

export function WallpaperPicker({
  prefs,
  change,
}: Pick<ReturnType<typeof usePreferences>, "prefs" | "change">) {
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
      <h3 className={title}>Tapeta</h3>
      <div className="mb-2.5 flex items-center gap-3">
        {wallpapers.map(({ name, preview }, wall) => {
          if (wall === customWall && !prefs.photo) return null;
          return (
            <Button
              variant="choice"
              key={name}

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
            </Button>
          );
        })}
      </div>
      <div className="flex items-center gap-2.5">
        <Button
          variant="chip"
          size="compact"

          onClick={() => input.current?.click()}
        >
          <ImagePlus />
          Wybierz zdjęcie
        </Button>
        {prefs.photo && (
          <Button
            variant="chip"
            size="compact"

            onClick={() =>
              change({
                photo: "",
                wall: prefs.wall === customWall ? defaults.wall : prefs.wall,
              })
            }
          >
            Usuń zdjęcie
          </Button>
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
    </>
  );
}
