import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { usePortal } from "@/components/layout/portal-context";
import { addDays, weekOf } from "@/lib/calendar-dates";
import { eventTimestamp, monthGridRange } from "./calendar-layout";

export function useCalendarEvents(scope: "selected" | "today" = "selected") {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { day, today, view, selected } = usePortal();
  const selectedDay = scope === "today" ? today : day;
  const monthly = scope === "selected" && view === "Miesiąc";
  const singleDay = scope === "today" || view === "Dzień";
  const start = singleDay ? selectedDay : weekOf(day)[0];
  const { from, to } = monthly
    ? monthGridRange(day)
    : { from: start, to: addDays(start, singleDay ? 1 : 7) };

  const range = {
    from: eventTimestamp(from, "00:00"),
    to: eventTimestamp(to, "00:00"),
  };
  const result = useQuery(
    api.calendar.getCalendarRange,
    isAuthenticated ? range : "skip",
  );

  // Keep the search hit selected in the grid even beyond the range limit.
  const events = result?.events ?? [];
  const extra = useQuery(
    api.calendar.getEvent,
    isAuthenticated &&
      scope === "selected" &&
      selected &&
      result?.truncated &&
      !events.some((event) => event._id === selected)
      ? { id: selected }
      : "skip",
  );
  const includeExtra =
    extra && extra.startDate >= range.from && extra.startDate < range.to;

  return {
    events: includeExtra
      ? [...events, extra].sort((a, b) => a.startDate - b.startDate)
      : events,
    truncated: result?.truncated ?? false,
    coursesTruncated: result?.coursesTruncated ?? false,
    isLoading: isLoading || (isAuthenticated && result === undefined),
  };
}
