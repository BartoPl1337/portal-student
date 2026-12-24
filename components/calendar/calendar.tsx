"use client";

import { useRef, useState } from "react";
import { useCalendarView } from "./use-calendar-view";
import { cn } from "@/lib/utils";
import { timeAt, eventId } from "./calendar-layout";
import { EventForm } from "./event-form";
import type { Entry } from "@/components/data/portal-data";
import { CalendarLegend } from "./calendar-legend";
import { CalendarDetails } from "./calendar-details";
import { usePortal } from "@/components/layout/portal-context";
import { CalendarToolbar } from "./calendar-toolbar";
import { CalendarGrid } from "./calendar-grid";
import { WeekPicker } from "./week-picker";

import "@event-calendar/react/index.css";
import "./calendar.css";

export default function Calendar() {
  const { open } = usePortal();
  const [view, setView] = useState("Tydzień");
  const [selected, select] = useState("");
  const [hidden, hide] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const side = useRef<HTMLElement>(null);
  const calendar = useCalendarView(view, hidden, selected);
  const { active, monthly } = calendar;

  function inspect(entry: Entry) {
    select(eventId(entry));
    if (!side.current?.offsetWidth)
      open({
        title: "Szczegóły",
        body: <CalendarDetails id={eventId(entry)} />,
      });
  }

  function edit(date: string, minute = 16 * 60) {
    open({
      title: "Nowe wydarzenie",
      body: (
        <EventForm
          day={date}
          start={timeAt(minute)}
          end={timeAt(Math.min(1439, minute + 60))}
        />
      ),
    });
  }
  return (
    <div className="@container flex min-h-0 flex-1 flex-col">
      <CalendarToolbar
        view={view}
        setView={setView}
        hidden={hidden}
        hide={hide}
        zoomed={zoomed}
        setZoomed={setZoomed}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        select={select}
        edit={edit}
      />
      <div
        className={cn(
          "grid min-h-0 flex-1 grid-cols-1 gap-4 min-[850px]:grid-rows-[minmax(0,1fr)]",
          !collapsed && "@min-[900px]:grid-cols-[minmax(0,1fr)_26%]",
        )}
      >
        <div className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-rule bg-(--base)/20">
          {!monthly && <WeekPicker select={select} />}
          <CalendarGrid
            view={view}
            zoomed={zoomed}
            calendar={calendar}
            inspect={inspect}
            edit={edit}
            select={select}
            setView={setView}
          />
        </div>
        <aside
          ref={side}
          className={cn(
            "hidden min-w-0 space-y-2 overflow-y-auto [scrollbar-width:thin]",
            !collapsed && "@min-[900px]:block",
          )}
        >
          <CalendarDetails
            key={active && eventId(active)}
            id={active ? eventId(active) : ""}
          />
          <CalendarLegend />
        </aside>
      </div>
      <div className="mt-3 hidden mobile:block">
        <CalendarLegend />
      </div>
    </div>
  );
}
