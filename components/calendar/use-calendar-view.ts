import { useSyncExternalStore } from "react";
import type { Calendar as EC } from "@event-calendar/react";
import { clock, weekOf } from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";
import { category, eventId } from "./calendar-layout";

const mobileQuery = "(width < 850px)";
function subscribeMobile(refresh: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", refresh);
  return () => media.removeEventListener("change", refresh);
}

export function useCalendarView(
  view: string,
  hidden: string[],
  selected: string,
) {
  const { day, events } = usePortal();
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
  const dates = !weekly
    ? [day]
    : mobile
      ? week.slice(firstVisible, firstVisible + 2)
      : week;
  const hiddenDays = week.flatMap((date, index) =>
    dates.includes(date) ? [] : [((index + 1) % 7) as EC.dayOfWeek],
  );
  const entries = visible.filter((entry) =>
    monthly
      ? entry.day.slice(0, 7) === day.slice(0, 7) || eventId(entry) === selected
      : dates.includes(entry.day),
  );
  const active =
    entries.find((item) => eventId(item) === selected) ??
    entries.find((item) => item.day === day && item.start >= clock) ??
    entries.find((item) => item.day === day) ??
    entries[0];
  return { mobile, visible, entries, active, hiddenDays, monthly };
}
export type CalendarView = ReturnType<typeof useCalendarView>;
