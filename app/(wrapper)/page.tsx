import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import Dashboard from "@/components/dashboard";

export const metadata: Metadata = { title: "Dzisiaj" };

export default async function HomePage() {
  await requirePortalSession();
  return <Dashboard />;
}
