import { cn } from "@/lib/utils";
import {
  dateLabel,
  formatDate,
  today,
  weekOf,
} from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";

export function WeekPicker({ select }: { select: (id: string) => void }) {
  const { day, setDay } = usePortal();
  const week = weekOf(day);
  return (
    <div className="sticky top-0 z-30 grid shrink-0 grid-cols-7 rounded-t-xl border-b border-rule bg-(--base)/35 py-1 pl-14 backdrop-blur-xl mobile:pl-0">
      {week.map((date) => (
        <button
          key={date}
          aria-label={dateLabel(date)}
          aria-pressed={day === date}
          onClick={() => {
            setDay(date);
            select("");
          }}
          className="group flex-col justify-center gap-0 rounded-xl py-0 text-[12px] text-dim mobile:text-xs"
        >
          {formatDate(date, { weekday: "short" }).replace(".", "")}
          <span
            className={cn(
              "grid size-8 place-items-center rounded-full text-lg font-bold text-ink group-aria-pressed:bg-accent group-aria-pressed:text-on-accent mobile:size-8 mobile:text-base",
              date === today && "ring-1 ring-accent",
            )}
          >
            {Number(date.slice(-2))}
          </span>
        </button>
      ))}
    </div>
  );
}
