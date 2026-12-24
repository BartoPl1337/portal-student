import { useState } from "react";
import { Pencil, Plus, X } from "lucide-react";
import { category, eventId, linkedEvents } from "./calendar-layout";
import { dateLabel, formatDate } from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";
import { chip, field, iconButton } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { EventForm } from "./event-form";
import { card, caption } from "./detail-styles";
import { Marker } from "./marker";

export function CalendarDetails({ id }: { id: string }) {
  const { events, setEvents, open } = usePortal();
  const [adding, setAdding] = useState(false);
  const entry = events.find((item) => eventId(item) === id);
  if (!entry)
    return (
      <div className={card}>Wybierz wydarzenie, aby zobaczyć szczegóły.</div>
    );
  const linked = linkedEvents(entry, events);
  const available = events
    .filter((item) => item !== entry && !linked.includes(item))
    .sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
  function update(links: string[]) {
    setEvents((prev) =>
      prev.map((item) => (item === entry ? { ...item, links } : item)),
    );
    setAdding(false);
  }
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
        {linked.some((item) => item.sourceId === "exam") && (
          <span className="rounded-full bg-red-300/10 px-2 py-1 text-[11px] text-urgent">
            Kolokwium
          </span>
        )}
        <button
          aria-label="Edytuj wydarzenie"
          className={cn(iconButton, "ml-auto p-1.5 [&_svg]:size-4")}
          onClick={() =>
            open({
              title: "Edytuj wydarzenie",
              body: <EventForm day={entry.day} entry={entry} />,
            })
          }
        >
          <Pencil />
        </button>
      </div>
      <h2 className="mt-2 leading-tight wrap-anywhere">{entry.name}</h2>
      <div className="mt-2 text-dim">
        {dateLabel(entry.day)} · {entry.start}–{entry.end}
        <br />
        {entry.detail}
      </div>
      <div className="mt-3 border-t border-rule pt-2">
        <h3 className={caption}>Podpięte wydarzenia</h3>
        {linked.map((item) => (
          <div
            key={eventId(item)}
            className="flex items-center gap-2 border-b border-rule py-2"
          >
            <Marker entry={item} />
            <div className="flex-1 wrap-anywhere font-semibold">
              {item.name}
              <div className="text-xs font-normal text-dim">
                {formatDate(item.day, { day: "numeric", month: "long" })} ·{" "}
                {item.start}
              </div>
            </div>
            <button
              aria-label={`Odepnij ${item.name}`}
              className="rounded-full p-1.5 text-dim [&_svg]:size-4"
              onClick={() =>
                update(entry.links!.filter((key) => key !== eventId(item)))
              }
            >
              <X />
            </button>
          </div>
        ))}
        {adding ? (
          <select
            autoFocus
            aria-label="Wybierz wydarzenie"
            className={cn(field, "mt-3")}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value)
                update([...(entry.links ?? []), e.target.value]);
            }}
          >
            <option value="">Wybierz wydarzenie</option>
            {available.map((item) => (
              <option key={eventId(item)} value={eventId(item)}>
                {item.name} · {dateLabel(item.day)}, {item.start}
              </option>
            ))}
          </select>
        ) : (
          available.length > 0 && (
            <button
              className={cn(
                chip,
                "mt-3 w-full rounded-xl px-2 py-2 text-[13px] text-accent [&_svg]:size-4",
              )}
              onClick={() => setAdding(true)}
            >
              <Plus />
              Podepnij wydarzenie
            </button>
          )
        )}
      </div>
    </section>
  );
}
