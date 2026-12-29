import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { usePortal } from "@/components/layout/portal-context";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { CalendarEvent } from "./types";

export function DeleteEventButton({ id }: { id: CalendarEvent["_id"] }) {
  const { open } = usePortal();
  const deleteEvent = useMutation(api.calendar.deleteEvent);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await deleteEvent({ id });
      open(null);
    } catch {
      toast.error("Nie udało się usunąć wydarzenia.");
      setBusy(false);
    }
  }

  if (!confirming)
    return (
      <Button variant="chip" type="button" onClick={() => setConfirming(true)}>
        Usuń wydarzenie
      </Button>
    );
  return (
    <div
      role="group"
      aria-label="Potwierdź usunięcie"
      className="flex flex-wrap items-center justify-end gap-2"
    >
      <span className="mr-auto">Na pewno usunąć?</span>
      <Button
        autoFocus
        variant="chip"
        type="button"
        disabled={busy}
        onClick={() => setConfirming(false)}
      >
        Anuluj
      </Button>
      <Button
        variant="chip"
        type="button"
        className="text-urgent"
        disabled={busy}
        onClick={remove}
      >
        {busy ? "Usuwanie…" : "Usuń"}
      </Button>
    </div>
  );
}
