import { Search, Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { rooms } from "@/components/data/portal-data";
import { type Room } from "./types";
import { MaterialRow } from "./material-row";
import { useFavorites } from "./use-favorites";

const materials = rooms.flatMap((room) =>
  room.files.map((file) => ({ room, file })),
);

export function MaterialList({ room }: { room?: Room }) {
  const { favorites } = useFavorites();
  const [query, setQuery] = useState("");
  const [starred, setStarred] = useState(false);
  const term = query.trim().toLocaleLowerCase("pl-PL");
  const items = materials.filter(
    ({ room: course, file }) =>
      (!room || room === course) &&
      ((room && !starred) || favorites.has(file.id)) &&
      (!term ||
        (file.name + " " + file.description)
          .toLocaleLowerCase("pl-PL")
          .includes(term)),
  );
  if (room && !room.files.length)
    return (
      <p className="py-3 text-dim">W tym pokoju nie ma jeszcze materiałów. dasdas</p>
    );
  return (
    <>
      {room && (
        <div className="mb-2 flex gap-2.5 text-sm text-dim mobile:gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-rule bg-hover px-3 focus-within:border-accent mobile:gap-2 mobile:px-2.5">
            <Search className="size-[17px]" />
            <input
              type="search"
              aria-label="Szukaj w materiałach"
              placeholder="Szukaj w materiałach"
              className="min-w-0 flex-1 py-2.5 text-ink placeholder:text-dim mobile:text-[13px]"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button
            aria-pressed={starred}
            aria-label="Ulubione"
            title="Ulubione"
            className="min-h-11 justify-center rounded-xl border border-rule bg-hover px-3 aria-pressed:bg-active aria-pressed:text-accent"
            onClick={() => setStarred(!starred)}
          >
            <Star className={cn("size-[17px]", starred && "fill-current")} />
            <span className="max-[540px]:hidden">Ulubione</span>
          </button>
        </div>
      )}
      {!items.length && (
        <p role="status" className="py-3 text-dim">
          {term
            ? "Brak pasujących materiałów."
            : "Zaznacz gwiazdką materiał w pokoju, a pojawi się tutaj."}
        </p>
      )}
      <ul>
        {items.map(({ room: course, file }) => (
          <MaterialRow
            key={file.id}
            course={course}
            file={file}
            compact={!!room}
          />
        ))}
      </ul>
    </>
  );
}
