import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import Calendar from "@/components/calendar";

export const metadata: Metadata = { title: "Kalendarz" };

export default async function CalendarPage() {
  await requirePortalSession();
  return <Calendar />;
}
