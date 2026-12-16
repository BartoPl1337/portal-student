"use client";

import { ArrowLeft, Compass, Layers } from "lucide-react";
import Link from "next/link";
import { usePreferences } from "@/components/portal-preferences";
import { brand, panel, portal, primaryButton } from "@/components/portal-styles";
import { cn } from "@/lib/utils";

export default function NotFound() {
  const { style, prefs } = usePreferences();

  return (
    <main
      id="studio"
      className={cn(portal, "grid min-h-dvh place-items-center px-4 py-6")}
      data-light={prefs.light}
      data-wall={prefs.wall}
      style={style}
      lang="pl"
    >
      <section
        className={cn(
          panel,
          "flex w-full max-w-md flex-col items-center px-8 py-10 text-center",
        )}
      >
        <div className={cn(brand, "mb-6 justify-center")}>
          <Layers aria-hidden />
          Student Portal
        </div>
        <span className="mb-4 grid size-14 place-items-center rounded-2xl border border-rule bg-active text-accent">
          <Compass className="size-7" />
        </span>
        <h1>Strona nie istnieje</h1>
        <p className="mt-2.5 mb-6 text-sm text-dim">
          Nie znaleźliśmy szukanego widoku. Sprawdź adres lub wróć do planu dnia.
        </p>
        <Link href="/" className={primaryButton}>
          <ArrowLeft />
          Wróć do planu dnia
        </Link>
      </section>
    </main>
  );
}
