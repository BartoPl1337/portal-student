import type { CalendarEvent } from "@/components/calendar/types";
import {
  eventStart,
  eventEnd,
  eventDetail,
  eventDay,
  category,
  eventIsPast,
} from "@/components/calendar/calendar-layout";
import { row } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { minutes } from "@/lib/calendar-dates";
import { usePortal } from "@/components/layout/portal-context";
import { EventDetails } from "./event-details";

export function Agenda({ entries }: { entries: CalendarEvent[] }) {
  const { open, today, clock } = usePortal();
  const next = entries.find(
    (entry) => eventDay(entry) === today && eventStart(entry) >= clock,
  );
  if (!entries.length)
    return <p className="py-6 text-dim">Brak wydarzeń na ten dzień.</p>;
  return entries.map((entry) => {
    const start = eventStart(entry),
      end = eventEnd(entry);
    const name = entry.title,
      detail = eventDetail(entry);
    const past = eventIsPast(entry, today, clock);
    const upcoming = entry === next;
    return (
      <button
        key={entry._id}
        onClick={() =>
          open({ title: name, body: <EventDetails entry={entry} /> })
        }
        className={cn(
          row,
          "min-h-[77px] gap-[15px] compact:min-h-[70px] compact:gap-[9px] short:min-h-[66px] mobile:text-[14px]",
          past && "opacity-[0.68]",
          upcoming &&
            "-mx-[9px] my-1.5 w-[calc(100%+18px)] rounded-[17px] border border-accent/26 bg-[linear-gradient(95deg,var(--active),#ffffff0d)] py-3.5 pr-3 pl-[13px] shadow-[inset_0_1px_0_#ffffff47] last:border hover:rounded-[17px] hover:bg-transparent hover:shadow-[0_0_0_1px_var(--accent)]",
        )}
      >
        <time className="w-[49px] flex-none font-[570] tabular-nums mobile:w-[42px]">
          {start}
          {end && <small>{end}</small>}
        </time>
        <span
          className={cn(
            "min-w-0 flex-1 border-l-[3px] pl-3.5 compact:pl-[9px] mobile:pl-[7px]",
            upcoming ? "border-accent" : "border-(--tone)",
          )}
          style={
            {
              "--tone": category(entry).color,
            } as React.CSSProperties
          }
        >
          <b>{name}</b>
          {detail && <small>{detail}</small>}
        </span>
        {upcoming ? (
          <strong className="rounded-2xl bg-active px-2.5 py-[5px] text-[13px] font-semibold whitespace-nowrap text-accent compact:px-1.5 compact:py-1 compact:text-[12px] mobile:w-10 mobile:bg-transparent mobile:p-0 mobile:text-[11px] mobile:whitespace-normal">
            Za {minutes(start) - minutes(clock)} min
          </strong>
        ) : past ? (
          <Check />
        ) : null}
      </button>
    );
  });
}
