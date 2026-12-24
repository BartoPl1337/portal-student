import { type Entry } from "@/components/data/portal-data";
import { cn } from "@/lib/utils";

export function Marker({ entry }: { entry: Entry }) {
  return (
    <span
      aria-label={
        entry.sourceId === "exam" ? "Kolokwium" : "Powiązane wydarzenie"
      }
      className={cn(
        "inline-block size-2 shrink-0",
        entry.sourceId === "exam"
          ? "rounded-[2px] bg-[#ff918d]"
          : "rounded-full bg-dim",
      )}
    />
  );
}
