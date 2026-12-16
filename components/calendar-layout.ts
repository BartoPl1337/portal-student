import { minutes, type Entry } from "./portal-data";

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

export function category(entry: Entry) {
  return categories[
    entry.isPersonal || entry.id || entry.sourceId === "pixels"
      ? 1
      : entry.courseId !== undefined || entry.room !== undefined
        ? 0
        : 2
  ];
}

export function eventId(entry: Entry) {
  return entry.convexId ?? entry.id ?? entry.sourceId ?? "";
}

export function linkedEvents(entry: Entry, events: Entry[]) {
  return events.filter((item) => entry.links?.includes(eventId(item)));
}

export function monthStart(day: string, offset = 0) {
  const date = new Date(day);
  date.setUTCMonth(date.getUTCMonth() + offset, 1);
  return date.toISOString().slice(0, 10);
}

// Leave enough room to move an isolated event without stretching it across the day.
export function calendarRange(entries: Entry[], fit: boolean) {
  const starts = entries.map((item) => Math.floor(minutes(item.start) / 60));
  const ends = entries.map((item) => Math.ceil(minutes(item.end) / 60));
  if (!fit || !entries.length)
    return { start: Math.min(8, ...starts), end: Math.max(19, ...ends) };
  const first = Math.min(...starts);
  const last = Math.max(...ends);
  const padding = Math.max(0, Math.floor((6 - (last - first)) / 2));
  const start = Math.min(18, Math.max(0, first - padding));
  return { start, end: Math.max(start + 6, last) };
}
