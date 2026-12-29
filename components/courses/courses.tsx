"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { legacyRoomNames } from "@/components/data/portal-data";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { RoomList } from "./room-list";
import { RoomDetails } from "./room-details";
import { BackToRooms } from "./back-to-rooms";

export function Courses({
  selected,
  showAnnouncement,
}: {
  selected?: string;
  showAnnouncement: boolean;
}) {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const courses = useQuery(
    api.courses.getCourses,
    isAuthenticated ? {} : "skip",
  );
  // Preserve bookmarks from the original anchor-based room list.
  useEffect(() => {
    const match = /^#room-(\d+)$/.exec(location.hash);
    if (!selected && match && legacyRoomNames[Number(match[1])])
      router.replace(`/courses?room=${Number(match[1])}`);
  }, [router, selected]);

  if (courses === undefined) {
    return <p>Ładowanie kursów...</p>;
  }

  if (selected !== undefined) {
    // Older dashboard links use the index in the original room list.
    const legacyName = /^\d+$/.test(selected)
      ? legacyRoomNames[Number(selected)]
      : undefined;
    const course =
      courses.find((item) => item._id === selected) ??
      courses.find((item) => item.name === legacyName);

    if (!course) {
      return (
        <>
          <BackToRooms />
          <p>Nie znaleziono kursu lub nie masz do niego dostępu.</p>
        </>
      );
    }

    return (
      <RoomDetails
        key={`${course._id}-${showAnnouncement}`}
        course={course}
        showAnnouncement={showAnnouncement}
      />
    );
  }

  return <RoomList courses={courses} />;
}
