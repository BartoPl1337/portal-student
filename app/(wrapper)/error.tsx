"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { chip, heading, primaryButton } from "@/components/portal-styles";

export default function PortalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="rounded-[22px] border border-rule bg-hover p-6">
      <div className={`${heading} flex items-center gap-3`}>
        <AlertTriangle className="size-7 text-urgent" />
        <h1>Nie udało się wczytać modułu</h1>
      </div>
      <p className="mb-5 max-w-prose text-sm text-dim">
        Wystąpił błąd podczas renderowania tego widoku. Możesz spróbować
        ponownie lub wrócić na stronę główną.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <button className={primaryButton} onClick={reset}>
          <RotateCcw />
          Odśwież widok
        </button>
        <Link href="/" className={chip}>
          Wróć do planu dnia
        </Link>
      </div>
    </section>
  );
}
