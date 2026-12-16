import { useSyncExternalStore } from "react";

export type LiveClock = {
  today: string;
  clock: string;
  nowMs: number;
};

const pad2 = (value: number) => String(value).padStart(2, "0");

export function toLocalDayIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toLocalTimeHm(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function localDateTimeToMs(day: string, time: string): number {
  const [year, month, date] = day.split("-").map(Number);
  const [hours, mins] = time.split(":").map(Number);
  return new Date(year, month - 1, date, hours, mins, 0, 0).getTime();
}

export function msToLocalDay(ms: number): string {
  return toLocalDayIso(new Date(ms));
}

export function msToLocalTime(ms: number): string {
  return toLocalTimeHm(new Date(ms));
}

export function formatFileSize(bytes: number): string {
  const unit = bytes >= 1e6 ? "MB" : bytes >= 1000 ? "kB" : "B";
  const value = bytes / (unit === "MB" ? 1e6 : unit === "kB" ? 1000 : 1);
  return (
    value.toLocaleString("pl-PL", { maximumFractionDigits: 1 }) + " " + unit
  );
}

export function formatTimestamp(ms: number): string {
  return new Date(ms).toLocaleString("pl-PL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
  });
}

export function formatRelativeDue(dueMs: number, todayIso: string): string {
  const dueIso = msToLocalDay(dueMs);
  if (dueIso === todayIso) return "Dzisiaj";

  const [y, m, d] = todayIso.split("-").map(Number);
  const tomorrow = new Date(y, m - 1, d + 1);
  if (dueIso === toLocalDayIso(tomorrow)) return "Jutro";

  return new Date(dueMs).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
  });
}

const FALLBACK_SNAPSHOT: LiveClock = {
  today: "2026-05-12",
  clock: "09:55",
  nowMs: Date.UTC(2026, 4, 12, 9, 55),
};

let cachedSnapshot: LiveClock | null = null;

function readCurrentSnapshot(): LiveClock {
  const now = new Date();
  const today = toLocalDayIso(now);
  const clock = toLocalTimeHm(now);
  if (
    cachedSnapshot &&
    cachedSnapshot.today === today &&
    cachedSnapshot.clock === clock
  ) {
    return cachedSnapshot;
  }
  cachedSnapshot = {
    today,
    clock,
    nowMs: now.getTime(),
  };
  return cachedSnapshot;
}

const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void) {
  listeners.add(listener);
  if (!intervalId && typeof window !== "undefined") {
    intervalId = setInterval(() => {
      for (const callback of listeners) callback();
    }, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

export function useLiveClock(): LiveClock {
  return useSyncExternalStore(
    subscribeClock,
    readCurrentSnapshot,
    () => FALLBACK_SNAPSHOT,
  );
}
