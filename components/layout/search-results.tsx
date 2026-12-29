import { dateLabel } from "@/lib/calendar-dates";
import { useCalendarEvents } from "@/components/calendar/use-calendar-events";
import { eventDay, eventStart } from "@/components/calendar/calendar-layout";
import { field, row } from "@/components/shared/portal-styles";
import { useState } from "react";
import Link from "next/link";
import { navigation, news, rooms } from "@/components/data/portal-data";
import { usePortal } from "./portal-context";

export function SearchResults() {
  const { setDay } = usePortal();
  const { events } = useCalendarEvents();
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
      label: `${entry.title} · ${dateLabel(eventDay(entry))}, ${eventStart(entry)}`,
      href: "/calendar",
      day: eventDay(entry),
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
