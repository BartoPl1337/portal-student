"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { legacyRoomNames } from "@/components/data/portal-data";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { RoomList } from "./room-list";
import { RoomDetails } from "./room-details";
import { BackToRooms } from "./back-to-rooms";
import { MaterialPreview } from "@/components/materials/material-preview";

export function Courses({
  selected,
  showAnnouncement,
  materialId,
}: {
  selected?: string;
  showAnnouncement: boolean;
  materialId?: string;
}) {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const result = useQuery(
    api.courses.getCourseList,
    isAuthenticated ? {} : "skip",
  );
  // Preserve bookmarks from the original anchor-based room list.
  useEffect(() => {
    const match = /^#room-(\d+)$/.exec(location.hash);
    if (!selected && match && legacyRoomNames[Number(match[1])])
      router.replace(`/courses?room=${Number(match[1])}`);
  }, [router, selected]);

  if (result === undefined) {
    return <p>Ładowanie kursów...</p>;
  }
  const { courses, truncated } = result;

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
      <>
        <RoomDetails
          key={`${course._id}-${showAnnouncement}-${materialId ?? ""}`}
          course={course}
          showAnnouncement={showAnnouncement && !materialId}
        />
        {materialId && (
          <MaterialPreview
            courseId={course._id}
            resourceId={materialId}
            close={() =>
              router.replace(`/courses?room=${course._id}`, { scroll: false })
            }
          />
        )}
      </>
    );
  }

  return (
    <>
      {truncated && (
        <p role="status" className="mb-3 text-dim">
          Lista pokoi i aktualności obejmuje tylko część Twoich kursów.
        </p>
      )}
      {(!truncated || courses.length > 0) && <RoomList courses={courses} />}
    </>
  );
}
