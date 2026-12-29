import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import type { CalendarEvent } from "@/components/calendar/types";
import {
  eventTime,
  eventDetail,
  eventDay,
} from "@/components/calendar/calendar-layout";
import { chip, primaryButton } from "@/components/shared/portal-styles";
import Link from "next/link";
import { dateLabel } from "@/lib/calendar-dates";
import { usePortal } from "@/components/layout/portal-context";

export function EventDetails({ entry }: { entry: CalendarEvent }) {
  const { open, setDay } = usePortal();
  const deleteEvent = useMutation(api.calendar.deleteEvent);
  const day = eventDay(entry),
    detail = eventDetail(entry);
  async function remove() {
    try {
      await deleteEvent({ id: entry._id });
      open(null);
    } catch {
      toast.error("Nie udało się usunąć wydarzenia.");
    }
  }
  return (
    <>
      <p>
        {dateLabel(day)}, {eventTime(entry)}
        <br />
        {detail}
      </p>
      {entry.visibility === "private" ? (
        <button className={chip} onClick={remove}>
          Usuń własne wydarzenie
        </button>
      ) : entry.courseId ? (
        <Link
          className={primaryButton}
          href={`/courses?room=${entry.courseId}`}
        >
          Otwórz pokój
        </Link>
      ) : (
        <Link
          className={primaryButton}
          href="/calendar"
          onClick={() => setDay(day)}
        >
          Otwórz kalendarz
        </Link>
      )}
    </>
  );
}
