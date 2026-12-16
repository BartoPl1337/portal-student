import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import { Materials } from "@/components/material-list";
import { heading } from "@/components/portal-styles";

export const metadata: Metadata = { title: "Pliki" };

export default async function MaterialsPage() {
  await requirePortalSession();
  return (
    <>
      <h1 className={heading}>Pliki</h1>
      <Materials />
    </>
  );
}
