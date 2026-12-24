import { formatDate, dateLabel, weekOf } from "@/components/data/portal-data";

export function CalendarTitle({ view, day }: { view: string; day: string }) {
  const weekly = view === "Tydzień";
  const monthly = view === "Miesiąc";
  const week = weekOf(day);
  const title = monthly
    ? formatDate(day, { month: "long", year: "numeric" })
    : weekly
      ? formatDate(week[0], {
          day: "numeric",
          month:
            week[0].slice(0, 7) === week[6].slice(0, 7) ? undefined : "short",
        }) +
        "–" +
        formatDate(week[6], { day: "numeric", month: "long", year: "numeric" })
      : dateLabel(day);
  return (
    <h1 className="mr-auto text-[25px] mobile:text-[18px] max-[355px]:text-[16px]">
      {title}
    </h1>
  );
}
