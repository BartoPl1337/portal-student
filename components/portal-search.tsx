"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { dateLabel, navigation, news, rooms } from "./portal-data";
import { field, row } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

export function PortalSearch() {
  const { events, setDay, isLive } = usePortal();
  const [query, setQuery] = useState("");
  const term = query.trim();
  const remoteResults = useQuery(
    api.search.globalSearch,
    isLive && term.length >= 2 ? { term } : "skip",
  );

  const localItems: { label: string; href: string; day?: string }[] = [
    ...navigation,
    ...(!isLive
      ? [
          ...rooms.flatMap((room, index) =>
            [room.name, ...room.files.map((file) => file.name)].map((label) => ({
              label,
              href: `/courses?room=${index}`,
            })),
          ),
          ...news.map(({ title: label }, index) => ({
            label,
            href: `/announcements#news-${index}`,
          })),
        ]
      : []),
    ...events.map((entry) => ({
      label: `${entry.name} · ${dateLabel(entry.day)}, ${entry.start}`,
      href: "/calendar",
      day: entry.day,
    })),
  ];

  const lowerTerm = term.toLocaleLowerCase("pl-PL");
  const localMatches = localItems.filter((item) =>
    item.label.toLocaleLowerCase("pl-PL").includes(lowerTerm),
  );

  const remoteMatches = remoteResults
    ? [
        ...remoteResults.courses.map((item) => ({
          label: `Przedmiot · ${item.label}`,
          href: item.href,
        })),
        ...remoteResults.resources.map((item) => ({
          label: `Plik · ${item.label}`,
          href: item.href,
        })),
        ...remoteResults.announcements.map((item) => ({
          label: `Ogłoszenie · ${item.label}`,
          href: item.href,
        })),
        ...remoteResults.forumPosts.map((item) => ({
          label: `Forum · ${item.label}`,
          href: item.href,
        })),
      ]
    : [];

  const matches = [...remoteMatches, ...localMatches];

  return (
    <>
      <input
        className={field}
        autoFocus
        aria-label="Szukaj"
        placeholder="Przedmiot, plik, wątek, wydarzenie…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.map((item, index) => (
        <Link
          className={row}
          key={`${item.href}-${index}`}
          href={item.href}
          onClick={() => {
            if ("day" in item && typeof item.day === "string") setDay(item.day);
          }}
        >
          {item.label}
        </Link>
      ))}
      {!matches.length && <p>Brak wyników.</p>}
    </>
  );
}
