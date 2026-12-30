import { useConvexAuth, useQuery_experimental as useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CalendarDetails } from "./calendar-details";
import type { CalendarEvent } from "./types";

export function EventPreview({ id }: { id: CalendarEvent["_id"] }) {
  const { isAuthenticated } = useConvexAuth();
  const result = useQuery({
    query: api.calendar.getEvent,
    args: isAuthenticated ? { id } : "skip",
  });
  if (result.status === "pending")
    return <p role="status">Ładowanie wydarzenia…</p>;
  if (result.status !== "success" || !result.data)
    return <p role="alert">Nie można otworzyć tego wydarzenia.</p>;
  return <CalendarDetails entry={result.data} />;
}
