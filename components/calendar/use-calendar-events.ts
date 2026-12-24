import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { schedule, rooms, type Entry } from "@/components/data/portal-data";

const storedEvents = z.array(
  z
    .object({
      name: z.string(),
      detail: z.string(),
      day: z.iso.date(),
      start: z.iso.time({ precision: -1 }),
      end: z.iso.time({ precision: -1 }),
      id: z.string().optional(),
      sourceId: z.string().optional(),
      links: z.array(z.string()).optional(),
      room: z
        .number()
        .int()
        .min(0)
        .max(rooms.length - 1)
        .optional(),
    })
    .refine((entry) => entry.start < entry.end),
);

export function useCalendarEvents(userId?: string) {
  const key = "student-calendar-v1:" + (userId ?? "guest");
  const [state, setState] = useState({ key: "", events: schedule });
  useEffect(() => {
    let events = schedule;
    try {
      const raw = localStorage.getItem(key);
      if (raw)
        events = storedEvents
          .parse(JSON.parse(raw))
          .map((item, index) =>
            item.id || item.sourceId ? item : { ...schedule[index], ...item },
          );
    } catch {
      toast.error("Nie udało się odczytać zapisanego planu.");
    }
    // Synchronize the shared portal state with the current account's browser storage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ key, events });
  }, [key]);
  const events = state.key === key ? state.events : schedule;
  function setEvents(update: (previous: Entry[]) => Entry[]) {
    const next = update(events);
    setState({ key, events: next });
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      toast.error("Zmiany będą widoczne tylko do odświeżenia strony.");
    }
  }
  return { events, setEvents };
}
