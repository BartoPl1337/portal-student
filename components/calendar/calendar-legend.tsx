import { categories } from "./calendar-layout";
import { cn } from "@/lib/utils";
import { card } from "./detail-styles";

export function CalendarLegend() {
  return (
    <section className={cn(card, "space-y-1.5")}>
      <h3 className="text-xs font-bold text-dim">Legenda</h3>
      {categories.map((item) => (
        <div key={item.name} className="flex items-center gap-2">
          <span
            className="size-3 rounded-sm"
            style={{ background: item.color }}
          />
          {item.name}
        </div>
      ))}
    </section>
  );
}
