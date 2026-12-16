"use client";

import { useMutation, useQuery } from "convex/react";
import { FileText, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatShortDate } from "@/lib/date-time";
import { cn } from "@/lib/utils";
import { PersonalFiles } from "./personal-files";
import { formatDate, rooms } from "./portal-data";
import {
  iconButton,
  newsSpacing,
  primaryButton,
  sectionHeader,
} from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

export type DemoRoom = (typeof rooms)[number];

export type LiveCourseMaterial = {
  _id: Id<"courseResources">;
  title: string;
  description: string;
  fileName: string;
  url: string | null;
  publishedAt: number;
  isFavorite: boolean;
  canDelete?: boolean;
  courseName?: string;
  courseShortName?: string;
  instructor?: string;
};

export function LiveMaterialList({
  items,
  courseName,
  inRoom = false,
}: {
  items: LiveCourseMaterial[];
  courseName?: string;
  inRoom?: boolean;
}) {
  const { open } = usePortal();
  const toggleFavorite = useMutation(api.materials.toggleFavorite);
  const deleteResource = useMutation(api.materials.deleteCourseResource);
  const [query, setQuery] = useState("");
  const [starred, setStarred] = useState(false);

  const term = query.trim().toLocaleLowerCase("pl-PL");
  const filtered = items.filter(
    (item) =>
      (!starred || item.isFavorite) &&
      (!term ||
        `${item.title} ${item.description} ${item.fileName}`
          .toLocaleLowerCase("pl-PL")
          .includes(term)),
  );

  if (inRoom && !items.length) {
    return (
      <p className="py-3 text-dim">W tym pokoju nie ma jeszcze materiałów.</p>
    );
  }

  return (
    <>
      {inRoom && (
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
      {!filtered.length && (
        <p role="status" className="py-3 text-dim">
          {term
            ? "Brak pasujących materiałów."
            : "Zaznacz gwiazdką materiał w pokoju, a pojawi się tutaj."}
        </p>
      )}
      <ul>
        {filtered.map((item) => {
          const favLabel = item.isFavorite
            ? "Usuń z ulubionych"
            : "Dodaj do ulubionych";
          return (
            <li
              key={item._id}
              className="flex items-center gap-2 border-b border-rule last:border-0"
            >
              <button
                className={cn(
                  "min-w-0 flex-1 rounded-xl px-[3px] wrap-anywhere",
                  inRoom
                    ? "min-h-[62px] py-2 mobile:min-h-[70px]"
                    : "min-h-[70px] py-3",
                )}
                onClick={() =>
                  open({
                    title: item.title,
                    body: (
                      <>
                        <small>{courseName ?? item.courseName}</small>
                        <p>{item.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {item.url && (
                            <a
                              className={primaryButton}
                              href={item.url}
                              target="_blank"
                              rel="noopener"
                            >
                              <FileText />
                              Otwórz plik
                            </a>
                          )}
                          <button
                            className={primaryButton}
                            onClick={() => {
                              void toggleFavorite({
                                resourceId: item._id,
                              }).catch(() =>
                                toast.error(
                                  "Nie udało się zaktualizować ulubionych.",
                                ),
                              );
                            }}
                          >
                            <Star
                              className={
                                item.isFavorite ? "fill-current" : undefined
                              }
                            />
                            {favLabel}
                          </button>
                        </div>
                      </>
                    ),
                  })
                }
              >
                <FileText className={inRoom ? "text-accent" : "text-dim"} />
                <span>
                  <b className="font-[590]">{item.title}</b>
                  <small className="text-[14px] mobile:text-[13px]">
                    {inRoom
                      ? item.description
                      : `${item.courseShortName ?? ""} · ${item.instructor ?? ""}`}
                  </small>
                </span>
              </button>
              {inRoom && (
                <time
                  className="shrink-0 text-[13px] text-dim max-[540px]:hidden"
                  dateTime={new Date(item.publishedAt).toISOString()}
                >
                  {formatShortDate(item.publishedAt)}
                </time>
              )}
              <button
                className={cn(
                  iconButton,
                  "size-11",
                  item.isFavorite ? "text-accent" : "text-dim",
                )}
                title={favLabel}
                aria-label={`${favLabel} – ${item.title}`}
                onClick={() => {
                  void toggleFavorite({ resourceId: item._id }).catch(() =>
                    toast.error("Nie udało się zapisać ulubionych."),
                  );
                }}
              >
                <Star
                  className={item.isFavorite ? "fill-current" : undefined}
                />
              </button>
              {item.canDelete && (
                <button
                  className={cn(
                    iconButton,
                    "size-11 text-dim hover:text-urgent",
                  )}
                  aria-label={`Usuń materiał ${item.title}`}
                  onClick={() => {
                    void deleteResource({ resourceId: item._id })
                      .then(() => toast.success("Usunięto materiał."))
                      .catch(() =>
                        toast.error("Nie udało się usunąć materiału."),
                      );
                  }}
                >
                  <Trash2 />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

const demoMaterials = rooms.flatMap((room) =>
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

function useDemoFavorites() {
  const { user } = usePortal();
  const key = "student-favorites-v1:" + (user?.id ?? "demo");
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
  const favorites = new Set(saved ? saved.split(",").filter(Boolean) : []);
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

function DemoFavoriteButton({
  file,
  full = false,
}: {
  file: DemoRoom["files"][number];
  full?: boolean;
}) {
  const { favorites, toggle } = useDemoFavorites();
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

export function MaterialList({ room }: { room?: DemoRoom }) {
  const { open } = usePortal();
  const { favorites } = useDemoFavorites();
  const [query, setQuery] = useState("");
  const [starred, setStarred] = useState(false);
  const term = query.trim().toLocaleLowerCase("pl-PL");
  const items = demoMaterials.filter(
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
                        <DemoFavoriteButton file={file} full />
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
            <DemoFavoriteButton file={file} />
          </li>
        ))}
      </ul>
    </>
  );
}

function LiveFavoriteMaterialsSection() {
  const favorites = useQuery(api.materials.listFavorites, {});
  if (!favorites) {
    return <p className="py-3 text-sm text-dim">Wczytywanie ulubionych…</p>;
  }
  return <LiveMaterialList items={favorites} />;
}

export function Materials() {
  const { isLive, isDemo } = usePortal();
  if (!isLive && !isDemo) return <p role="status">Wczytywanie plików…</p>;
  return (
    <>
      <PersonalFiles />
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
        {isDemo ? <MaterialList /> : <LiveFavoriteMaterialsSection />}
      </section>
    </>
  );
}
