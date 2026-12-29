import type { CalendarEvent } from "./types";
import { eventTime, eventDetail } from "./calendar-layout";

export function EventTile({
  item,
  start,
  end,
  hourHeight,
  monthly,
  mobile,
  fit,
}: {
  item: CalendarEvent;
  start: Date;
  end: Date;
  hourHeight: number;
  monthly: boolean;
  mobile: boolean;
  fit: boolean;
}) {
  const detail = item.location || item.description;
  const hours = (end.getTime() - start.getTime()) / 3_600_000;
  const tileHeight = hours * hourHeight;
  return (
    <div
      className="w-full min-w-0 overflow-hidden"
      aria-label={[item.title, eventTime(item), eventDetail(item)]
        .filter(Boolean)
        .join(", ")}
    >
      <b className="block truncate">{item.title}</b>
      {!monthly && detail && tileHeight >= (mobile ? 36 : 33) && (
        <div className="truncate text-[11px] text-dim">{detail}</div>
      )}
      {!monthly && !fit && tileHeight >= 53 && (
        <div className="truncate text-[11px] text-dim">{eventTime(item)}</div>
      )}
    </div>
  );
}
