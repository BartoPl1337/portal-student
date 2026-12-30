"use client";

import { useEffect } from "react";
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
