import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import { AnnouncementsView } from "@/components/announcements-view";

export const metadata: Metadata = { title: "Ogłoszenia" };

export default async function AnnouncementsPage() {
  await requirePortalSession();
  return <AnnouncementsView />;
}
