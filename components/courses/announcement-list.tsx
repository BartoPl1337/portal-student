import { useEffect } from "react";
import { usePortal } from "@/components/layout/portal-context";
import type { Course } from "./types";
import { useRoomAnnouncements } from "./use-room-announcements";

export function AnnouncementList({ courseId }: { courseId: Course["_id"] }) {
  const { announcements } = useRoomAnnouncements(courseId);
  const { setReadNotices } = usePortal();

  useEffect(() => {
    if (!announcements?.length) return;
    setReadNotices((previous) => {
      const added = announcements
        .map(({ _id }) => _id)
        .filter((id) => !previous.includes(id));
      return added.length ? [...previous, ...added] : previous;
    });
  }, [announcements, setReadNotices]);

  if (announcements === undefined)
    return <p className="py-3 text-dim">Ładowanie ogłoszeń…</p>;
  if (!announcements.length)
    return (
      <p className="py-3 text-dim">W tym pokoju nie ma jeszcze ogłoszeń.</p>
    );
  return announcements.map(
    ({ _id, _creationTime, title, content, authorName }) => (
      <article
        key={_id}
        className="border-b border-rule py-3 wrap-anywhere last:border-0"
      >
        <h2>{title}</h2>
        <small>
          {authorName} ·{" "}
          <time dateTime={new Date(_creationTime).toISOString()}>
            {new Date(_creationTime).toLocaleString("pl-PL", {
              day: "numeric",
              month: "long",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Europe/Warsaw",
            })}
          </time>
        </small>
        <p className="mt-3 max-w-prose whitespace-pre-line">{content}</p>
      </article>
    ),
  );
}
