import { useCalendarEvents } from "./use-calendar-events";
import { useSyncExternalStore } from "react";
import type { Calendar as EC } from "@event-calendar/react";
import { weekOf } from "@/lib/calendar-dates";
import { usePortal } from "@/components/layout/portal-context";
import { category, eventDay, eventStart } from "./calendar-layout";

const mobileQuery = "(width < 850px)";
function subscribeMobile(refresh: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", refresh);
  return () => media.removeEventListener("change", refresh);
}

export function useCalendarView() {
  const { day, view, today, clock, selected, hidden } = usePortal();
  const { events, truncated, coursesTruncated, isLoading } =
    useCalendarEvents();
  const weekly = view === "Tydzień";
  const monthly = view === "Miesiąc";
  const week = weekOf(day);

  const visible = events.filter(
    (item) => !hidden.includes(category(item).name),
  );
  const mobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(mobileQuery).matches,
    () => false,
  );
  const firstVisible = Math.min(week.indexOf(day), 5);
  const dates =
    weekly && mobile ? week.slice(firstVisible, firstVisible + 2) : week;
  const hiddenDays = week.flatMap((date, index) =>
    dates.includes(date) ? [] : [((index + 1) % 7) as EC.dayOfWeek],
  );
  const entries = hiddenDays.length
    ? visible.filter((entry) => dates.includes(eventDay(entry)))
    : visible;
  const active =
    entries.find((item) => item._id === selected) ??
    entries.find(
      (item) =>
        eventDay(item) === day && (day !== today || eventStart(item) >= clock),
    ) ??
    entries.find((item) => eventDay(item) === day) ??
    (monthly
      ? entries.find((item) => eventDay(item).slice(0, 7) === day.slice(0, 7))
      : entries[0]);
  return {
    mobile,
    entries,
    truncated,
    coursesTruncated,
    isLoading,
    active,
    hiddenDays,
    monthly,
  };
}
export type CalendarView = ReturnType<typeof useCalendarView>;
