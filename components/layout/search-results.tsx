import {
  useConvexAuth,
  useQuery_experimental as useQuery,
} from "convex/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  eventDayAt,
  eventTimeAt,
} from "@/components/calendar/calendar-layout";
import { useCourses } from "@/components/courses/use-courses";
import { navigation, news } from "@/components/data/portal-data";
import { field, row } from "@/components/shared/portal-styles";
import { api } from "@/convex/_generated/api";
import { dateLabel } from "@/lib/calendar-dates";
import { usePortal } from "./portal-context";

type Item = { key: string; label: string; href: string; day?: string };

export function SearchResults() {
  const { setDay } = usePortal();
  const { isAuthenticated } = useConvexAuth();
  const { courses } = useCourses();
  const [query, setQuery] = useState("");
  const term = query.trim();
  const [searched, setSearched] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearched(term), 250);
    return () => clearTimeout(timer);
  }, [term]);
  const search = useQuery({
    query: api.search.searchPortal,
    args:
      isAuthenticated && searched.length >= 2 ? { term: searched } : "skip",
  });
  const searching =
    term.length >= 2 && (term !== searched || search.status === "pending");
  const found =
    term === searched && search.status === "success" ? search.data : undefined;

  const local: Item[] = [
    ...navigation.map(({ label, href }) => ({ key: href, label, href })),
    ...courses.map(({ _id, name }) => ({
      key: _id,
      label: name,
      href: `/courses?room=${_id}`,
    })),
    ...news.map(({ title }, index) => ({
      key: `news-${index}`,
      label: title,
      href: `/announcements#news-${index}`,
    })),
  ].filter(({ label }) =>
    label.toLocaleLowerCase("pl-PL").includes(term.toLocaleLowerCase("pl-PL")),
  );
  const items: Item[] = [
    ...local,
    ...(found?.materials ?? []).map(({ _id, title, courseId, courseName }) => ({
      key: _id,
      label: `${title} · ${courseName}`,
      href: `/courses?room=${courseId}`,
    })),
    ...(found?.events ?? []).map(({ _id, title, startDate }) => ({
      key: _id,
      label: `${title} · ${dateLabel(eventDayAt(startDate))}, ${eventTimeAt(startDate)}`,
      href: "/calendar",
      day: eventDayAt(startDate),
    })),
  ];
  const status = searching
    ? "Szukanie…"
    : term.length >= 2 && search.status === "error"
      ? "Nie udało się przeszukać plików i wydarzeń."
      : !items.length
        ? "Brak wyników."
        : undefined;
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
      {items.map((item) => (
        <Link
          className={row}
          key={item.key}
          href={item.href}
          onClick={() => {
            if (item.day !== undefined) setDay(item.day);
          }}
        >
          {item.label}
        </Link>
      ))}
      {status && <p role="status">{status}</p>}
    </>
  );
}
