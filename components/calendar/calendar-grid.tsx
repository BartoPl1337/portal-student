import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import type { CalendarEvent } from "./types";
import { useLayoutEffect, useRef, useState } from "react";
import {
  EventCalendar,
  TimeGrid,
  DayGrid,
  Interaction,
  type Calendar as EC,
} from "@event-calendar/react";
import {
  eventTimestamp,
  gridDateTime,
  calendarRange,
  timeAt,
  category,
} from "./calendar-layout";
import type { CalendarView } from "./use-calendar-view";

import { usePortal } from "@/components/layout/portal-context";
import { EventTile } from "./event-tile";

// EventCalendar returns local Date objects; the portal stores wall-clock times.
function localDay(value: Date) {
  return [
    value.getFullYear().toString().padStart(4, "0"),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}
function withinDay({ event }: EC.EventDropInfo | EC.EventResizeInfo) {
  return localDay(event.start) === localDay(event.end);
}

export function CalendarGrid({
  zoomed,
  calendar,
  inspect,
  edit,
  select,
}: {
  zoomed: boolean;
  calendar: CalendarView;
  inspect: (entry: CalendarEvent) => void;
  edit: (date: string, minute?: number) => void;
  select: (id: string) => void;
}) {
  const { mobile, entries, isLoading, active, hiddenDays, monthly } = calendar;
  const { view, setView, day, setDay, today, clock } = usePortal();
  const [height, setHeight] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setHeight(entry.contentRect.height),
    );
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, []);
  const weekly = view === "Tydzień";

  const fit = !mobile && !zoomed;
  const loadedRange = calendarRange(entries, fit);
  // Keep the visible hours while the next week loads, so the grid does not jump.
  const [lastRange, setLastRange] = useState(loadedRange);
  if (
    !isLoading &&
    (lastRange.start !== loadedRange.start || lastRange.end !== loadedRange.end)
  )
    setLastRange(loadedRange);
  const range = isLoading ? lastRange : loadedRange;
  const fittedHour = Math.floor(height / (range.end - range.start));
  const hourHeight = mobile
    ? 51
    : fit
      ? Math.max(18, fittedHour)
      : Math.max(82, fittedHour * 1.5);
  const updateEvent = useMutation(api.calendar.updateEvent);
  async function change({
    event,
    revert,
  }: EC.EventDropInfo | EC.EventResizeInfo) {
    const item = entries.find((item) => item._id === event.id);
    if (item?.visibility !== "private") return revert();
    const day = localDay(event.start);
    try {
      await updateEvent({
        id: item._id,
        startDate: eventTimestamp(day, event.start.toTimeString().slice(0, 5)),
        endDate:
          item.endDate === undefined &&
          event.start.getTime() === event.end.getTime()
            ? undefined
            : eventTimestamp(day, event.end.toTimeString().slice(0, 5)),
      });
      select(item._id);
    } catch {
      revert();
      toast.error("Nie udało się zmienić terminu.");
    }
  }
  return (
    <div
      ref={viewport}
      aria-busy={isLoading}
      className="relative min-h-0 min-[850px]:flex-1"
    >
      {isLoading && (
        <p
          role="status"
          className="pointer-events-none absolute top-2 right-3 z-20 rounded-full border border-rule bg-solid px-3 py-1 text-[12px] text-dim"
        >
          Wczytywanie wydarzeń…
        </p>
      )}
      <EventCalendar
        className="portal-calendar min-[850px]:h-full"
        plugins={[TimeGrid, DayGrid, Interaction]}
        view={
          monthly ? "dayGridMonth" : weekly ? "timeGridWeek" : "timeGridDay"
        }
        date={day}
        locale="pl-PL"
        firstDay={1}
        headerToolbar={{ start: "", center: "", end: "" }}
        height={mobile ? "auto" : "100%"}
        dayMaxEvents={monthly && !mobile}
        moreLinkContent={({ num }) => `+${num} więcej`}
        hiddenDays={hiddenDays}
        highlightedDates={[day]}
        allDaySlot={false}
        slotMinTime={timeAt(range.start * 60)}
        slotMaxTime={timeAt(range.end * 60)}
        slotDuration="01:00"
        slotHeight={hourHeight}
        snapDuration="00:15"
        slotEventOverlap={false}
        eventLongPressDelay={300}
        dragConstraint={(info) =>
          withinDay(info) &&
          (localDay(info.event.start) > today ||
            (localDay(info.event.start) === today &&
              info.event.start.toTimeString().slice(0, 5) > clock))
        }
        resizeConstraint={withinDay}
        eventDrop={change}
        eventResize={change}
        dateClick={({ date }) => {
          if (monthly) {
            setDay(localDay(date));
            setView("Dzień");
            select("");
          } else edit(localDay(date), date.getHours() * 60 + date.getMinutes());
        }}
        events={entries.map((item) => {
          const editable = item.visibility === "private";
          const { color } = category(item);
          return {
            id: item._id,
            editable,
            durationEditable: !monthly && editable,
            title: item.title,
            start: gridDateTime(item.startDate),
            // The grid represents a point in time with equal start and end.
            end: gridDateTime(item.endDate ?? item.startDate),
            textColor: color,
            backgroundColor: `color-mix(in srgb, ${color} 19%, var(--base))`,
            classNames: [
              item === active ? "is-active" : "",
              editable ? "is-editable" : "",
            ].filter(Boolean),
            extendedProps: { item },
          };
        })}
        eventClick={({ event }) =>
          inspect(event.extendedProps.item as CalendarEvent)
        }
        eventContent={({ event }) => (
          <EventTile
            item={event.extendedProps.item as CalendarEvent}
            start={event.start}
            end={event.end}
            hourHeight={hourHeight}
            monthly={monthly}
            mobile={mobile}
            fit={fit}
          />
        )}
      />
    </div>
  );
}
