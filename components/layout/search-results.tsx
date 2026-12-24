import { field, row } from "@/components/shared/portal-styles";
import { useState } from "react";
import Link from "next/link";
import {
  dateLabel,
  navigation,
  news,
  rooms,
} from "@/components/data/portal-data";
import { usePortal } from "./portal-context";

export function SearchResults() {
  const { events, setDay } = usePortal();
  const [query, setQuery] = useState("");
  const items: { label: string; href: string; day?: string }[] = [
    ...navigation,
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
    ...events.map((entry) => ({
      label: `${entry.name} · ${dateLabel(entry.day)}, ${entry.start}`,
      href: "/calendar",
      day: entry.day,
    })),
  ];
  const term = query.trim().toLowerCase();
  const matches = items.filter((item) =>
    item.label.toLowerCase().includes(term),
  );
  return (
    <>
      <input
        className={field}
        autoFocus
        aria-label="Szukaj"
        placeholder="Przedmiot, plik, wydarzenie…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.map((item, index) => (
        <Link
          className={row}
          key={index}
          href={item.href}
          onClick={() => {
            if (item.day !== undefined) setDay(item.day);
          }}
        >
          {item.label}
        </Link>
      ))}
      {!matches.length && <p>Brak wyników.</p>}
    </>
  );
}
