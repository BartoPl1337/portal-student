import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { storedEventsSchema } from "@/lib/schemas/calendar";
import { buildDemoSchedule, type Entry } from "./portal-data";

export function useDemoCalendarEvents(todayIso: string) {
  const defaultSchedule = useMemo(() => buildDemoSchedule(todayIso), [todayIso]);
  const key = `student-calendar-demo-v2:${todayIso}`;
  const [state, setState] = useState<{ key: string; events: Entry[] }>({
    key: "",
    events: defaultSchedule,
  });

  useEffect(() => {
    let loaded = defaultSchedule;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        loaded = storedEventsSchema
          .parse(JSON.parse(raw))
          .map((item, index) =>
            item.id || item.sourceId
              ? item
              : { ...defaultSchedule[index], ...item },
          );
      }
    } catch {
      toast.error("Nie udało się odczytać zapisanego planu demo.");
    }
    // Synchronize the demo calendar state with browser storage for the active date.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ key, events: loaded });
  }, [key, defaultSchedule]);

  const events = state.key === key ? state.events : defaultSchedule;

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
