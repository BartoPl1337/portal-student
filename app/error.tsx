"use client";

import { AlertTriangle, Layers, RotateCcw } from "lucide-react";
import Link from "next/link";
import { usePreferences } from "@/components/portal-preferences";
import {
  brand,
  chip,
  panel,
  portal,
  primaryButton,
} from "@/components/portal-styles";
import { cn } from "@/lib/utils";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
        <span className="mb-4 grid size-14 place-items-center rounded-2xl border border-rule bg-active text-urgent">
          <AlertTriangle className="size-7" />
        </span>
        <h1>Coś poszło nie tak</h1>
        <p className="mt-2.5 mb-6 text-sm text-dim">
          Wystąpił nieoczekiwany błąd podczas ładowania portalu. Spróbuj ponownie.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <button className={primaryButton} onClick={reset}>
            <RotateCcw />
            Spróbuj ponownie
          </button>
          <Link href="/" className={chip}>
            Strona główna
          </Link>
        </div>
      </section>
    </main>
  );
}
