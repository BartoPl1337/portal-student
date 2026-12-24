import { categories } from "./calendar-layout";
import { cn } from "@/lib/utils";
import { card, caption } from "./detail-styles";

export function CalendarLegend() {
  return (
    <section className={cn(card, "space-y-1.5")}>
      <h3 className={caption}>Legenda</h3>
      {categories.map((item) => (
        <div key={item.name} className="flex items-center gap-2">
          <span
            className="size-3 rounded-sm"
            style={{ background: item.color }}
          />
          {item.name}
        </div>
      ))}
      <div className="flex items-center gap-2 border-t border-rule pt-2">
        <span className="size-2 rounded-[2px] bg-[#ff918d]" />
        Podpięte kolokwium
      </div>
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-dim" />
        Inne podpięte wydarzenie
      </div>
    </section>
  );
}
