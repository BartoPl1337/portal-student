"use client";

import { FileText, Search, Star } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { PersonalFiles } from "./personal-files";
import { cn } from "@/lib/utils";
import { formatDate, rooms } from "./portal-data";
import {
  iconButton,
  newsSpacing,
  primaryButton,
  sectionHeader,
} from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

type Room = (typeof rooms)[number];
const materials = rooms.flatMap((room) =>
  room.files.map((file) => ({ room, file })),
);

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("favorites-changed", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("favorites-changed", refresh);
  };
}

function useFavorites() {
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

function FavoriteButton({
  file,
  full = false,
}: {
  file: Room["files"][number];
  full?: boolean;
}) {
  const { favorites, toggle } = useFavorites();
  const active = favorites.has(file.id);
  const label = active ? "Usuń z ulubionych" : "Dodaj do ulubionych";
  return (
    <button
      className={
        full
          ? primaryButton
          : cn(iconButton, "size-11", active ? "text-accent" : "text-dim")
      }
      title={label}
      aria-label={full ? label : `${label} – ${file.name}`}
      onClick={() => toggle(file.id)}
    >
      <Star className={active ? "fill-current" : undefined} />
      {full && label}
    </button>
  );
}

export function MaterialList({ room }: { room?: Room }) {
  const { open } = usePortal();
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
      <p className="py-3 text-dim">W tym pokoju nie ma jeszcze materiałów.</p>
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
          <li
            key={file.id}
            className="flex items-center gap-2 border-b border-rule last:border-0"
          >
            <button
              className={cn(
                "min-w-0 flex-1 rounded-xl px-[3px] wrap-anywhere",
                room
                  ? "min-h-[62px] py-2 mobile:min-h-[70px]"
                  : "min-h-[70px] py-3",
              )}
              onClick={() =>
                open({
                  title: file.name,
                  body: (
                    <>
                      <small>{course.name}</small>
                      <p>{file.description}</p>
                      <div className="flex flex-wrap gap-2">
                        <a
                          className={primaryButton}
                          href={file.href}
                          target="_blank"
                          rel="noopener"
                        >
                          <FileText />
                          Otwórz PDF
                        </a>
                        <FavoriteButton file={file} full />
                      </div>
                    </>
                  ),
                })
              }
            >
              <FileText className={room ? "text-accent" : "text-dim"} />
              <span>
                <b className="font-[590]">{file.name}</b>
                <small className="text-[14px] mobile:text-[13px]">
                  {room
                    ? file.description
                    : course.short + " · " + course.instructor}
                </small>
              </span>
            </button>
            {room && (
              <time
                className="shrink-0 text-[13px] text-dim max-[540px]:hidden"
                dateTime={file.publishedAt}
              >
                {formatDate(file.publishedAt.slice(0, 10), {
                  day: "numeric",
                  month: "long",
                })}
              </time>
            )}
            <FavoriteButton file={file} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function Materials() {
  const { user, sessionPending } = usePortal();
  if (sessionPending) return <p role="status">Wczytywanie plików…</p>;
  const owner = user?.id ?? "guest";
  return (
    <>
      <PersonalFiles key={owner} owner={owner} />
      <section className={newsSpacing}>
        <div className={sectionHeader}>
          <h2>Ulubione z pokoi</h2>
          <Link
            className="rounded-lg px-2 py-2 text-sm text-accent"
            href="/courses"
          >
            Przejdź do pokoi
          </Link>
        </div>
        <MaterialList />
      </section>
    </>
  );
}
