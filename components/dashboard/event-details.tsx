import { Button } from "@/components/ui/button";
import { DeleteEventButton } from "@/components/calendar/delete-event-button";
import type { CalendarEvent } from "@/components/calendar/types";
import {
  eventTime,
  eventDetail,
  eventDay,
} from "@/components/calendar/calendar-layout";
import Link from "next/link";
import { dateLabel } from "@/lib/calendar-dates";
import { usePortal } from "@/components/layout/portal-context";

export function EventDetails({ entry }: { entry: CalendarEvent }) {
  const { setDay } = usePortal();
  const day = eventDay(entry),
    detail = eventDetail(entry);
  return (
    <>
      <p>
        {dateLabel(day)}, {eventTime(entry)}
        <br />
        {detail}
      </p>
      {entry.visibility === "private" ? (
        <DeleteEventButton id={entry._id} />
      ) : entry.courseId ? (
        <Button asChild variant="primary">
          <Link href={`/courses?room=${entry.courseId}`}>Otwórz pokój</Link>
        </Button>
      ) : (
        <Button asChild variant="primary">
          <Link href="/calendar" onClick={() => setDay(day)}>
            Otwórz kalendarz
          </Link>
        </Button>
      )}
    </>
  );
}
