import { RoomList } from "@/components/room-list";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string | string[]; tab?: string | string[] }>;
}) {
  const { room, tab } = await searchParams;
  return (
    <RoomList
      showAnnouncement={tab === "announcements"}
      selected={typeof room === "string" ? room : undefined}
    />
  );
}
