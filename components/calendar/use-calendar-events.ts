import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { usePortal } from "@/components/layout/portal-context";
import { addDays, weekOf } from "@/lib/calendar-dates";
import { eventTimestamp, monthStart } from "./calendar-layout";

export function useCalendarEvents(scope: "selected" | "today" = "selected") {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { day, today, view } = usePortal();
  const selectedDay = scope === "today" ? today : day;
  const monthly = scope === "selected" && view === "Miesiąc";
  const singleDay = scope === "today" || view === "Dzień";
  const from = singleDay
    ? selectedDay
    : monthly
      ? monthStart(day)
      : weekOf(day)[0];
  const to = monthly ? monthStart(day, 1) : addDays(from, singleDay ? 1 : 7);

  const events = useQuery(
    api.calendar.getCalendar,
    isAuthenticated
      ? {
          from: eventTimestamp(from, "00:00"),
          to: eventTimestamp(to, "00:00"),
        }
      : "skip",
  );

  return {
    events: events ?? [],
    isLoading: isLoading || (isAuthenticated && events === undefined),
  };
}
