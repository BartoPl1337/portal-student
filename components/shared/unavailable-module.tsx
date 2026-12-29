import { Button } from "@/components/ui/button";
import Link from "next/link";

export function UnavailableModule() {
  return (
    <>
      <p className="py-6 text-dim">Ten moduł nie jest jeszcze dostępny.</p>
      <Button asChild variant="chip">
        <Link href="/">Wróć do planu dnia</Link>
      </Button>
    </>
  );
}
