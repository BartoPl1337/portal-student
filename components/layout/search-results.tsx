import { useConvexAuth, useQuery_experimental as useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EventPreview } from "@/components/calendar/event-preview";
import { eventDayAt, eventTimeAt } from "@/components/calendar/calendar-layout";
import { useCourses } from "@/components/courses/use-courses";
import { navigation, news } from "@/components/data/portal-data";
import { field, row } from "@/components/shared/portal-styles";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { dateLabel } from "@/lib/calendar-dates";
import { usePortal } from "./portal-context";

export function SearchResults() {
  const { focusEvent, open } = usePortal();
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const { courses, truncated } = useCourses();
  const [query, setQuery] = useState("");
  const term = query.trim();
  const [searched, setSearched] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearched(term), 250);
    return () => clearTimeout(timer);
  }, [term]);
  const search = useQuery({
    query: api.search.searchPortal,
    args: isAuthenticated && searched.length >= 2 ? { term: searched } : "skip",
  });
  const searching =
    term.length >= 2 && (term !== searched || search.status === "pending");
  const found =
    term === searched && search.status === "success" ? search.data : undefined;

  const local = [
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
  const items = [
    ...local,
    ...(found?.materials ?? []).map(({ _id, title, courseId, courseName }) => ({
      key: _id,
      label: `${title} · ${courseName}`,
      href: `/courses?room=${courseId}&material=${_id}`,
    })),
  ];
  const status = searching
    ? "Szukanie…"
    : term.length >= 2 && search.status === "error"
      ? "Nie udało się przeszukać plików i wydarzeń."
      : !items.length && !found?.events.length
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
        <Link className={row} key={item.key} href={item.href}>
          {item.label}
        </Link>
      ))}
      {found?.events.map((event) => (
        <Button
          variant="row"
          key={event._id}
          onClick={() => {
            focusEvent(event);
            open({ title: "Szczegóły", body: <EventPreview id={event._id} /> });
            router.push("/calendar");
          }}
        >
          {event.title} · {dateLabel(eventDayAt(event.startDate))},{" "}
          {eventTimeAt(event.startDate)}
        </Button>
      ))}
      {status && <p role="status">{status}</p>}
      {(truncated || found?.coursesTruncated) && (
        <p className="text-dim">
          Wyszukiwanie obejmuje tylko część Twoich kursów.
        </p>
      )}
    </>
  );
}
