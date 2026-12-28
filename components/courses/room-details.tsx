import type { Course } from "./types";
import { GraduationCap } from "lucide-react";
import { BackToRooms } from "./back-to-rooms";
import { RoomTabs } from "./room-tabs";

export function RoomDetails({
  course,
  showAnnouncement,
}: {
  course: Course;
  showAnnouncement: boolean;
}) {
  return (
    <>
      <BackToRooms />
      <div className="mb-4 flex items-center gap-4 mobile:gap-2.5">
        <span className="grid size-[58px] shrink-0 place-items-center rounded-[17px] border border-rule bg-[linear-gradient(135deg,var(--active),transparent)] text-accent mobile:size-11 mobile:rounded-xl">
          <GraduationCap className="size-[30px] mobile:size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-[clamp(26px,2.6vw,36px)] wrap-anywhere mobile:text-[21px]">
            {course.name}
          </h1>
          <p className="mt-1 text-sm wrap-anywhere text-dim mobile:text-xs">
            Grupa {course.groupId}
          </p>
        </div>
      </div>
      {course.description && (
        <p className="mb-4 max-w-prose text-sm wrap-anywhere text-dim">
          {course.description}
        </p>
      )}
      <RoomTabs course={course} showAnnouncement={showAnnouncement} />
    </>
  );
}
