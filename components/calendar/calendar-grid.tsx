import { useLayoutEffect, useRef, useState } from "react";
import {
  EventCalendar,
  TimeGrid,
  DayGrid,
  Interaction,
  type Calendar as EC,
} from "@event-calendar/react";
import { calendarRange, timeAt, category, eventId } from "./calendar-layout";
import type { CalendarView } from "./use-calendar-view";
import type { Entry } from "@/components/data/portal-data";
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
  view,
  zoomed,
  calendar,
  inspect,
  edit,
  select,
  setView,
}: {
  view: string;
  zoomed: boolean;
  calendar: CalendarView;
  inspect: (entry: Entry) => void;
  edit: (date: string, minute?: number) => void;
  select: (id: string) => void;
  setView: (view: string) => void;
}) {
  const { mobile, entries, visible, active, hiddenDays, monthly } = calendar;
  const { events, setEvents, day, setDay } = usePortal();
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
  const range = calendarRange(entries, fit);
  const fittedHour = Math.floor(height / (range.end - range.start));
  const hourHeight = mobile
    ? 51
    : fit
      ? Math.max(18, fittedHour)
      : Math.max(82, fittedHour * 1.5);
  function change({ event }: EC.EventDropInfo | EC.EventResizeInfo) {
    const start = event.start.toTimeString().slice(0, 5);
    const end = event.end.toTimeString().slice(0, 5);
    setEvents((prev) =>
      prev.map((item) =>
        eventId(item) === event.id
          ? { ...item, day: localDay(event.start), start, end }
          : item,
      ),
    );
    select(String(event.id));
  }
  return (
    <div ref={viewport} className="min-h-0 min-[850px]:flex-1">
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
        hiddenDays={weekly ? hiddenDays : []}
        highlightedDates={[day]}
        allDaySlot={false}
        slotMinTime={timeAt(range.start * 60)}
        slotMaxTime={timeAt(range.end * 60)}
        slotDuration="01:00"
        slotHeight={hourHeight}
        snapDuration="00:15"
        slotEventOverlap={false}
        editable
        eventDurationEditable={!monthly}
        eventLongPressDelay={300}
        dragConstraint={withinDay}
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
        events={visible.map((item) => ({
          id: eventId(item),
          title: item.name,
          start: item.day + "T" + item.start,
          end: item.day + "T" + item.end,
          textColor: category(item).color,
          backgroundColor: `color-mix(in srgb, ${category(item).color} 19%, var(--base))`,
          classNames: item === active ? ["is-active"] : [],
          extendedProps: { item },
        }))}
        eventClick={({ event }) => inspect(event.extendedProps.item as Entry)}
        eventContent={({ event }) => (
          <EventTile
            item={event.extendedProps.item as Entry}
            start={event.start}
            end={event.end}
            hourHeight={hourHeight}
            weekly={weekly}
            monthly={monthly}
            mobile={mobile}
            fit={fit}
            events={events}
          />
        )}
      />
    </div>
  );
}
