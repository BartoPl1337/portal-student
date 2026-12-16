import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import { ProfileView } from "@/components/profile-view";

export const metadata: Metadata = { title: "Mój profil" };

export default async function ProfilePage() {
  await requirePortalSession();
  return <ProfileView />;
}
