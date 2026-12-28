import { Tabs } from "radix-ui";
import { MaterialList } from "@/components/materials/material-list";
import { AnnouncementList } from "./announcement-list";
import { GradeList } from "./grade-list";
import { useRoomAnnouncement } from "./use-room-announcement";
import type { Course } from "./types";

export function RoomTabs({
  course,
  showAnnouncement,
}: {
  course: Pick<Course, "_id" | "name" | "teacherName">;
  showAnnouncement: boolean;
}) {
  const { unread } = useRoomAnnouncement(course);

  return (
    <Tabs.Root defaultValue={showAnnouncement ? "Ogłoszenia" : "Materiały"}>
      <Tabs.List
        aria-label="Sekcje pokoju"
        className="mb-3.5 flex gap-6 border-b border-rule mobile:justify-between mobile:gap-0 mobile:text-[13px] max-[360px]:text-xs"
      >
        {["Materiały", "Ogłoszenia", "Moje oceny"].map((label) => (
          <Tabs.Trigger
            key={label}
            value={label}
            className="justify-center gap-1.5 border-b-2 border-transparent px-1 py-3 font-semibold text-dim data-[state=active]:border-accent data-[state=active]:text-accent mobile:px-0"
          >
            {label}
            {label === "Ogłoszenia" && unread && !showAnnouncement && (
              <span
                className="size-1.5 rounded-full bg-accent"
                title="Nowe ogłoszenie"
              />
            )}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="Materiały">
        <MaterialList courseId={course._id} />
      </Tabs.Content>
      <Tabs.Content value="Ogłoszenia">
        <AnnouncementList course={course} />
      </Tabs.Content>
      <Tabs.Content value="Moje oceny">
        <GradeList courseName={course.name} />
      </Tabs.Content>
    </Tabs.Root>
  );
}
