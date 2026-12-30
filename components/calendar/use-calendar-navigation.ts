import { useState } from "react";
import { category, eventDay } from "./calendar-layout";
import type { CalendarEvent } from "./types";

export function useCalendarNavigation(today: string) {
  const [day, chooseDay] = useState<string>();
  const [view, chooseView] = useState("Tydzień");
  const [selected, select] = useState<CalendarEvent["_id"]>();
  const [hidden, hide] = useState<string[]>([]);

  function setDay(date: string) {
    chooseDay(date);
    select(undefined);
  }

  function setView(next: string) {
    chooseView(next);
    select(undefined);
  }

  function focusEvent(
    event: Pick<CalendarEvent, "_id" | "startDate" | "visibility" | "type">,
  ) {
    chooseDay(eventDay(event));
    select(event._id);
    hide((previous) =>
      previous.filter((name) => name !== category(event).name),
    );
  }

  return {
    day: day ?? today,
    setDay,
    view,
    setView,
    selected,
    select,
    hidden,
    hide,
    focusEvent,
  };
}
