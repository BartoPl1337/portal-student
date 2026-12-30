"use client";

import { useEffect } from "react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { heading } from "@/components/shared/portal-styles";

export default function PortalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  if (error instanceof ConvexError && error.data === "Nie znaleziono profilu") {
    return (
      <div role="alert">
        <h1 className={heading}>Brak profilu w portalu</h1>
        <p className="mb-4 text-dim">
          Skontaktuj się z administratorem uczelni, aby uzupełnić profil
          przypisany do Twojego konta.
        </p>
        <Button asChild variant="primary">
          <Link href="/profile">Przejdź do konta</Link>
        </Button>
      </div>
    );
  }

  return (
    <div role="alert">
      <h1 className={heading}>Coś poszło nie tak</h1>
      <p className="mb-4 text-dim">
        Nie udało się wczytać tej strony. Spróbuj ponownie za chwilę.
      </p>
      <Button variant="primary" onClick={retry}>
        Spróbuj ponownie
      </Button>
    </div>
  );
}
