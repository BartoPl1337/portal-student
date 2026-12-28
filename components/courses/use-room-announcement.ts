import { rooms } from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";
import type { Course } from "./types";

export function useRoomAnnouncement(course: Pick<Course, "_id" | "name">) {
  const { user, readNotices } = usePortal();
  const announcement = rooms.find(
    (room) => room.name === course.name,
  )?.announcement;
  const noticeKey =
    announcement &&
    [user?.id ?? "guest", course._id, announcement.publishedAt].join(":");
  return {
    announcement,
    noticeKey,
    unread: !!noticeKey && !readNotices.includes(noticeKey),
  };
}
