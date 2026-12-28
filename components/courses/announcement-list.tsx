import { useEffect } from "react";
import { formatDate } from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";
import { useRoomAnnouncement } from "./use-room-announcement";
import type { Course } from "./types";

export function AnnouncementList({
  course,
}: {
  course: Pick<Course, "_id" | "name" | "teacherName">;
}) {
  const { announcement, noticeKey } = useRoomAnnouncement(course);
  const { setReadNotices } = usePortal();

  useEffect(() => {
    if (!noticeKey) return;
    setReadNotices((previous) =>
      previous.includes(noticeKey) ? previous : [...previous, noticeKey],
    );
  }, [noticeKey, setReadNotices]);

  return announcement ? (
    <article className="py-2">
      <h2>{announcement.title}</h2>
      <small>
        {course.teacherName} ·{" "}
        <time dateTime={announcement.publishedAt}>
          {formatDate(announcement.publishedAt.slice(0, 10), {
            day: "numeric",
            month: "long",
          })}
          , {announcement.publishedAt.slice(11, 16)}
        </time>
      </small>
      <p className="mt-3 max-w-prose">{announcement.text}</p>
    </article>
  ) : (
    <p className="py-3 text-dim">W tym pokoju nie ma jeszcze ogłoszeń.</p>
  );
}
