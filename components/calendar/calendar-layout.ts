import { addDays, minutes, weekOf } from "@/lib/calendar-dates";
import type { CalendarEvent } from "./types";
import { format, parseISO } from "date-fns";
import { tz } from "@date-fns/tz";

const options = { in: tz("Europe/Warsaw") };

export function timeAt(minute: number) {
  return [Math.floor(minute / 60), minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export const categories = [
  { name: "Zajęcia", color: "var(--accent)" },
  { name: "Własne wydarzenia", color: "light-dark(#194680, #91c6ff)" },
  { name: "Wydarzenia uczelniane", color: "light-dark(#632889, #d4a9ff)" },
];

export function category(event: Pick<CalendarEvent, "visibility" | "type">) {
  if (event.visibility === "private") {
    return categories[1];
  }

  if (event.type === "lecture") {
    return categories[0];
  }

  return categories[2];
}

export function eventTimestamp(day: string, time: string) {
  const value = parseISO(day + "T" + time, options);
  if (format(value, "yyyy-MM-dd'T'HH:mm", options) !== day + "T" + time)
    throw new Error("Nieprawidłowa godzina w strefie Europe/Warsaw");
  return value.getTime();
}

// Some hours are skipped when daylight saving time starts.
export function timeExists(day: string, time: string) {
  try {
    eventTimestamp(day, time);
    return true;
  } catch {
    return false;
  }
}

export function gridDateTime(timestamp: number) {
  return format(timestamp, "yyyy-MM-dd'T'HH:mm", options);
}

function eventEndDay(event: CalendarEvent) {
  return event.endDate === undefined
    ? undefined
    : format(event.endDate, "yyyy-MM-dd", options);
}

export function eventTime(event: CalendarEvent) {
  const end = eventEnd(event);
  return end ? eventStart(event) + "–" + end : eventStart(event);
}

export function eventIsPast(
  event: CalendarEvent,
  today: string,
  clock: string,
) {
  const last = event.endDate ?? event.startDate;
  return format(last, "yyyy-MM-dd HH:mm", options) <= today + " " + clock;
}

export function eventDetail(event: CalendarEvent) {
  return [event.description, event.location].filter(Boolean).join(" · ");
}

export function monthStart(day: string, offset = 0) {
  const date = new Date(day);
  date.setUTCMonth(date.getUTCMonth() + offset, 1);
  return date.toISOString().slice(0, 10);
}

// The month grid shows full weeks, including days of adjacent months.
export function monthGridRange(day: string) {
  const lastDay = addDays(monthStart(day, 1), -1);
  return {
    from: weekOf(monthStart(day))[0],
    to: addDays(weekOf(lastDay)[6], 1),
  };
}

// Leave enough room to move an isolated event without stretching it across the day.
export function calendarRange(entries: CalendarEvent[], fit: boolean) {
  const starts = entries.map((item) =>
    Math.floor(minutes(eventStart(item)) / 60),
  );
  const ends = entries.map((item, index) => {
    const end = eventEnd(item);
    if (!end) return starts[index] + 1;
    return eventDay(item) === eventEndDay(item)
      ? Math.ceil(minutes(end) / 60)
      : 24;
  });
  if (!fit || !entries.length)
    return { start: Math.min(8, ...starts), end: Math.max(19, ...ends) };
  const first = Math.min(...starts);
  const last = Math.max(...ends);
  const padding = Math.max(0, Math.floor((6 - (last - first)) / 2));
  const start = Math.min(18, Math.max(0, first - padding));
  return { start, end: Math.max(start + 6, last) };
}

export function eventDayAt(timestamp: number) {
  return format(timestamp, "yyyy-MM-dd", options);
}

export function eventTimeAt(timestamp: number) {
  return format(timestamp, "HH:mm", options);
}

export function eventDay(event: Pick<CalendarEvent, "startDate">) {
  return eventDayAt(event.startDate);
}

export function eventStart(event: CalendarEvent) {
  return eventTimeAt(event.startDate);
}

export function eventEnd(event: CalendarEvent) {
  return event.endDate === undefined
    ? undefined
    : format(event.endDate, "HH:mm", options);
}
