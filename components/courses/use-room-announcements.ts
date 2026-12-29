import { useConvexAuth, useQuery } from "convex/react";
import { usePortal } from "@/components/layout/portal-context";
import { api } from "@/convex/_generated/api";
import type { Course } from "./types";

export function useRoomAnnouncements(courseId: Course["_id"]) {
  const { isAuthenticated } = useConvexAuth();
  const { readNotices } = usePortal();
  const announcements = useQuery(
    api.courses.getCourseAnnouncements,
    isAuthenticated ? { courseId } : "skip",
  );
  return {
    announcements,
    unread: !!announcements?.some(({ _id }) => !readNotices.includes(_id)),
  };
}
