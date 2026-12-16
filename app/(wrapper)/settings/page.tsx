import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import { SettingsView } from "@/components/settings-view";

export const metadata: Metadata = { title: "Ustawienia" };

export default async function SettingsPage() {
  await requirePortalSession();
  return <SettingsView />;
}
