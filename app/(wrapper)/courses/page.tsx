import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import { RoomList } from "@/components/room-list";

export const metadata: Metadata = { title: "Pokoje" };

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string | string[]; tab?: string | string[] }>;
}) {
  await requirePortalSession();
  const { room, tab } = await searchParams;
  return (
    <RoomList
      showAnnouncement={tab === "announcements"}
      selected={typeof room === "string" ? room : undefined}
    />
  );
}
