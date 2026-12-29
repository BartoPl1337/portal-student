import { useCalendarEvents } from "./use-calendar-events";
import type { CalendarEvent } from "./types";
import { Pencil } from "lucide-react";
import { category, eventDay, eventTime, eventDetail } from "./calendar-layout";
import { dateLabel } from "@/lib/calendar-dates";
import { usePortal } from "@/components/layout/portal-context";
import { iconButton } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { EventForm } from "./event-form";
import { card } from "./detail-styles";

export function CalendarDetails({ id }: { id?: CalendarEvent["_id"] }) {
  const { open } = usePortal();
  const { events, isLoading } = useCalendarEvents();
  const entry = events.find((item) => item._id === id);
  if (isLoading) return <div className={card}>Wczytywanie wydarzeń…</div>;
  if (!entry)
    return (
      <div className={card}>Wybierz wydarzenie, aby zobaczyć szczegóły.</div>
    );
  return (
    <section
      aria-label="Szczegóły wydarzenia"
      className={cn(card, "border-l-[3px]")}
      style={{ borderLeftColor: category(entry).color }}
    >
      <div className="flex items-center gap-2">
        <span
          className="rounded-full bg-hover px-2 py-1 text-[11px] font-bold"
          style={{ color: category(entry).color }}
        >
          {category(entry).name}
        </span>
        {entry.visibility === "private" && (
          <button
            aria-label="Edytuj wydarzenie"
            className={cn(iconButton, "ml-auto p-1.5 [&_svg]:size-4")}
            onClick={() =>
              open({
                title: "Edytuj wydarzenie",
                body: <EventForm day={eventDay(entry)} entry={entry} />,
              })
            }
          >
            <Pencil />
          </button>
        )}
      </div>
      <h2 className="mt-2 leading-tight wrap-anywhere">{entry.title}</h2>
      <div className="mt-2 text-dim">
        {dateLabel(eventDay(entry))} · {eventTime(entry)}
        {eventDetail(entry) && <div>{eventDetail(entry)}</div>}
      </div>
    </section>
  );
}
