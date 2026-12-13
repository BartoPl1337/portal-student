import Link from "next/link";
import { chip } from "./portal-styles";

export function UnavailableModule() {
  return (
    <>
      <p className="py-6 text-dim">Ten moduł nie jest jeszcze dostępny.</p>
      <Link className={chip} href="/">
        Wróć do planu dnia
      </Link>
    </>
  );
}
