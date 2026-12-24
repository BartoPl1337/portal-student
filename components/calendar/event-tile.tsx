import { linkedEvents, eventId } from "./calendar-layout";
import { rooms, type Entry } from "@/components/data/portal-data";
import { Marker } from "./marker";

export function EventTile({
  item,
  start,
  end,
  hourHeight,
  weekly,
  monthly,
  mobile,
  fit,
  events,
}: {
  item: Entry;
  start: Date;
  end: Date;
  hourHeight: number;
  weekly: boolean;
  monthly: boolean;
  mobile: boolean;
  fit: boolean;
  events: Entry[];
}) {
  const hours = (end.getTime() - start.getTime()) / 3_600_000;
  const tileHeight = hours * hourHeight;
  const links = linkedEvents(item, events);
  const label =
    weekly && item.room !== undefined && item.name === rooms[item.room].name
      ? rooms[item.room].short
      : item.name;
  return (
    <div
      className="w-full min-w-0 overflow-hidden"
      aria-label={`${item.name}, ${item.start}–${item.end}, ${item.detail}`}
    >
      <div className="flex items-center gap-1">
        <b className="truncate">{label}</b>
        {links.slice(0, 2).map((link) => (
          <Marker key={eventId(link)} entry={link} />
        ))}
      </div>
      {!monthly && tileHeight >= (mobile ? 36 : 33) && (
        <div className="truncate text-[11px] text-dim">
          {item.detail.split(" · ").at(-1)}
        </div>
      )}
      {!monthly && !fit && tileHeight >= 53 && (
        <div className="truncate text-[11px] text-dim">
          {start.toTimeString().slice(0, 5)}–{end.toTimeString().slice(0, 5)}
        </div>
      )}
    </div>
  );
}
