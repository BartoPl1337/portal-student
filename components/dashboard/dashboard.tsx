"use client";
import { Button } from "@/components/ui/button";
import { sectionHeader, heading } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { useCalendarEvents } from "@/components/calendar/use-calendar-events";
import { eventIsPast } from "@/components/calendar/calendar-layout";
import Link from "next/link";
import { EventForm } from "@/components/calendar/event-form";
import { ArrowUpRight, Clock3, Plus } from "lucide-react";
import { Shortcuts } from "@/components/layout/shortcuts";
import { usePortal } from "@/components/layout/portal-context";
import { sectionLink } from "./dashboard-styles";
import { Agenda } from "./agenda";
import { Deadlines } from "./deadlines";

export default function Dashboard() {
  const { setDay, open, today, clock, todayLabel } = usePortal();

  const { events: entries, isLoading, truncated } = useCalendarEvents("today");
  return (
    <>
      <div className={cn(heading, "flex items-center gap-2.5")}>
        <div className="min-w-0 flex-1">
          <h1 className="first-letter:uppercase">{todayLabel}</h1>
          <div className="mt-2 flex items-center gap-2 text-[14px] text-dim compact:text-[13px] mobile:text-[12px]">
            <Clock3 className="w-4 mobile:hidden" />
            {clock}
            <span className="size-[3px] rounded-full bg-current" />
            {truncated ? (
              <span role="status">Plan dnia jest niepełny</span>
            ) : (
              <span>
                Pozostałe wydarzenia:{" "}
                {isLoading
                  ? "…"
                  : entries.filter((entry) => !eventIsPast(entry, today, clock))
                      .length}
              </span>
            )}
          </div>
        </div>
        <Button
          variant="primary"
          className="mobile:p-[9px]"
          aria-label="Dodaj wydarzenie"
          onClick={() =>
            open({
              title: "Nowe wydarzenie",
              body: <EventForm day={today} />,
            })
          }
        >
          <Plus />
          <span className="mobile:hidden">Wydarzenie</span>
        </Button>
      </div>

      <div className="grid grid-cols-[1.35fr_1fr] gap-[clamp(30px,4.4vw,74px)] compact:gap-[25px] mobile:block [&>div]:min-w-0 mobile:[&>div+div]:mt-[22px]">
        <div>
          <div className={sectionHeader}>
            <h2>Plan dnia</h2>
            <Link
              className={sectionLink}
              href="/calendar"
              onClick={() => setDay(today)}
            >
              Kalendarz
              <ArrowUpRight />
            </Link>
          </div>
          {isLoading ? (
            <p className="py-6 text-dim">Wczytywanie wydarzeń…</p>
          ) : truncated && !entries.length ? (
            <p className="py-6 text-dim">
              Nie ma wydarzeń w dostępnej części planu.
            </p>
          ) : (
            <Agenda entries={entries} />
          )}
        </div>
        <Deadlines />
      </div>
      <div className="mt-[21px] flex flex-wrap items-center gap-3.5 border-t border-rule pt-[15px] compact:mt-3 compact:gap-[9px] compact:pt-3 short:mt-2.5 short:pt-2.5 mobile:hidden expanded:[@media(height>760px)]:hidden">
        <b>Twoje pokoje</b>
        <Shortcuts />
      </div>
    </>
  );
}
