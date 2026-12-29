"use client";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";
import { usePortal } from "@/components/layout/portal-context";
import { heading } from "@/components/shared/portal-styles";

export default function SettingsPage() {
  const { customize } = usePortal();

  return (
    <>
      <h1 className={heading}>Ustawienia</h1>
      <Button variant="row" onClick={customize}>
        <SlidersHorizontal />
        Wygląd i nawigacja
      </Button>
    </>
  );
}
