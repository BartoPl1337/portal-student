import { Button } from "@/components/ui/button";
import { sectionHeader, newsSpacing } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowUpRight, Circle, CircleCheck } from "lucide-react";
import { Notices } from "@/components/announcements/notices";
import { tasks } from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";
import { sectionLink } from "./dashboard-styles";

export function Deadlines() {
  const { done, setDone } = usePortal();
  return (
    <div>
      <div className={sectionHeader}>
        <h2>Terminy</h2>
        <small aria-live="polite">
          {done.length} z {tasks.length} ukończone
        </small>
      </div>
      {tasks.map(({ name, course, date, urgent }) => {
        const checked = done.includes(name);
        return (
          <Button
            variant="row"
            key={name}
            aria-pressed={checked}
            className={cn(checked && "opacity-82 [&_svg]:text-accent")}
            onClick={() =>
              setDone(
                checked
                  ? done.filter((item) => item !== name)
                  : [...done, name],
              )
            }
          >
            {checked ? <CircleCheck /> : <Circle />}
            <span
              className={cn(
                "min-w-0 flex-1",
                checked && "line-through opacity-60",
              )}
            >
              <b>{name}</b>
              <small>{course}</small>
            </span>
            <span
              className={
                urgent
                  ? "text-[13px] font-semibold whitespace-nowrap text-urgent"
                  : ""
              }
            >
              {date}
            </span>
          </Button>
        );
      })}
      <div className={newsSpacing}>
        <div className={sectionHeader}>
          <h2>Ogłoszenia</h2>
          <Link className={sectionLink} href="/announcements">
            Wszystkie
            <ArrowUpRight />
          </Link>
        </div>
        <Notices />
      </div>
    </div>
  );
}
