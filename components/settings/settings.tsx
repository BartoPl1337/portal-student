"use client";

import { SlidersHorizontal } from "lucide-react";
import { usePortal } from "@/components/layout/portal-context";
import { heading, row } from "@/components/shared/portal-styles";

export default function SettingsPage() {
  const { customize } = usePortal();

  return (
    <>
      <h1 className={heading}>Ustawienia</h1>
      <button className={row} onClick={customize}>
        <SlidersHorizontal />
        Wygląd i nawigacja
      </button>
    </>
  );
}
