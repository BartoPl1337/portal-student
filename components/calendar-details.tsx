import { useState } from "react";
import { Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { category, eventId, linkedEvents, categories } from "./calendar-layout";
import { dateLabel, formatDate, type Entry } from "./portal-data";
import { usePortal } from "./sidebar-wrapper";
import { chip, field, iconButton } from "./portal-styles";
import { cn } from "@/lib/utils";
import { EventForm } from "./event-form";

const card = "rounded-2xl border border-rule bg-(--base)/35 p-3.5 text-[13px]";
const caption = "text-xs font-bold text-dim";

export function Marker({ entry }: { entry: Entry }) {
  const isExam = entry.eventType === "exam" || entry.sourceId === "exam";
  return (
    <span
      aria-label={isExam ? "Kolokwium" : "Powiązane wydarzenie"}
      className={cn(
        "inline-block size-2 shrink-0",
        isExam ? "rounded-[2px] bg-[#ff918d]" : "rounded-full bg-dim",
      )}
    />
  );
}

export function CalendarDetails({ id }: { id: string }) {
  const { events, updateEventLinks, open } = usePortal();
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
    if (!entry) return;
    void updateEventLinks(entry, links).catch(() =>
      toast.error("Nie udało się zapisać powiązań."),
    );
    setAdding(false);
  }
  const canModify = entry.canEdit !== false;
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
        {linked.some(
          (item) => item.eventType === "exam" || item.sourceId === "exam",
        ) && (
          <span className="rounded-full bg-red-300/10 px-2 py-1 text-[11px] text-urgent">
            Kolokwium
          </span>
        )}
        {canModify && (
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
        )}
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
            {canModify && (
              <button
                aria-label={`Odepnij ${item.name}`}
                className="rounded-full p-1.5 text-dim [&_svg]:size-4"
                onClick={() =>
                  update(
                    (entry.links ?? []).filter((key) => key !== eventId(item)),
                  )
                }
              >
                <X />
              </button>
            )}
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
          canModify &&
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

export function CalendarLegend() {
  return (
    <section className={cn(card, "space-y-1.5")}>
      <h3 className={caption}>Legenda</h3>
      {categories.map((item) => (
        <div key={item.name} className="flex items-center gap-2">
          <span
            className="size-3 rounded-sm"
            style={{ background: item.color }}
          />
          {item.name}
        </div>
      ))}
      <div className="flex items-center gap-2 border-t border-rule pt-2">
        <span className="size-2 rounded-[2px] bg-[#ff918d]" />
        Podpięte kolokwium
      </div>
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-dim" />
        Inne podpięte wydarzenie
      </div>
    </section>
  );
}
