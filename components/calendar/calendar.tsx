"use client";

import type { CalendarEvent } from "./types";
import { usePortal } from "@/components/layout/portal-context";
import { toast } from "sonner";
import { useRef, useState } from "react";
import { useCalendarView } from "./use-calendar-view";
import { cn } from "@/lib/utils";
import { timeAt } from "./calendar-layout";
import { EventForm } from "./event-form";
import { CalendarLegend } from "./calendar-legend";
import { CalendarDetails } from "./calendar-details";
import { EventPreview } from "./event-preview";
import { CalendarToolbar } from "./calendar-toolbar";
import { CalendarGrid } from "./calendar-grid";
import { WeekPicker } from "./week-picker";

import "@event-calendar/react/index.css";
import "./calendar.css";

export default function Calendar() {
  const { open, today, clock, select } = usePortal();
  const [collapsed, setCollapsed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const side = useRef<HTMLElement>(null);
  const calendar = useCalendarView();
  const { active, monthly, truncated } = calendar;

  function inspect(entry: CalendarEvent) {
    select(entry._id);
    if (!side.current?.offsetWidth)
      open({
        title: "Szczegóły",
        body: <EventPreview id={entry._id} />,
      });
  }

  function edit(date: string, minute?: number) {
    if (date < today) {
      toast.error("Wybierz dzisiejszą lub późniejszą datę.");
      return;
    }
    if (date === today && minute !== undefined && timeAt(minute) <= clock) {
      toast.error("Wybierz późniejszą godzinę rozpoczęcia.");
      return;
    }
    open({
      title: "Nowe wydarzenie",
      body: (
        <EventForm
          day={date}
          start={minute === undefined ? undefined : timeAt(minute)}
          end={
            minute === undefined ? "17:00" : timeAt(Math.min(1439, minute + 60))
          }
        />
      ),
    });
  }
  return (
    <div className="@container flex min-h-0 flex-1 flex-col">
      <CalendarToolbar
        zoomed={zoomed}
        setZoomed={setZoomed}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        edit={edit}
      />
      {truncated && (
        <p role="status" className="mb-3 rounded-xl bg-hover p-3 text-[13px]">
          {calendar.coursesTruncated
            ? "Plan jest niepełny. Obejmuje tylko część Twoich kursów."
            : "Widać tylko część wydarzeń. Pozostałe możesz znaleźć w wyszukiwarce portalu."}
        </p>
      )}
      <div
        className={cn(
          "grid min-h-0 flex-1 grid-cols-1 gap-4 min-[850px]:grid-rows-[minmax(0,1fr)]",
          !collapsed && "@min-[900px]:grid-cols-[minmax(0,1fr)_26%]",
        )}
      >
        <div className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-rule bg-(--base)/20">
          {!monthly && <WeekPicker />}
          <CalendarGrid
            zoomed={zoomed}
            calendar={calendar}
            inspect={inspect}
            edit={edit}
          />
        </div>
        <aside
          ref={side}
          className={cn(
            "hidden min-w-0 space-y-2 overflow-y-auto [scrollbar-width:thin]",
            !collapsed && "@min-[900px]:block",
          )}
        >
          <CalendarDetails entry={active} isLoading={calendar.isLoading} />
          <CalendarLegend />
        </aside>
      </div>
      <div className="mt-3 hidden mobile:block">
        <CalendarLegend />
      </div>
    </div>
  );
}
