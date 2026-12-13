"use client";

import {
  row,
  field,
  chip,
  primaryButton,
  sectionHeader,
  heading,
  newsSpacing,
} from "./portal-styles";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { CreateEvent, DayOptions } from "./event-form";
import {
  ArrowUpRight,
  Check,
  Circle,
  CircleCheck,
  Clock3,
  Plus,
} from "lucide-react";
import { Notices } from "./notices";
import { Shortcuts } from "./app-sidebar";
import {
  dateLabel,
  rooms,
  tasks,
  today,
  clock,
  type Entry,
} from "./portal-data";
import { usePortal } from "./sidebar-wrapper";

const sectionLink =
  "rounded-[9px] p-[7px] text-[13px] text-accent mobile:text-[12px] [&_svg]:size-4";

function minutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function EventDetails({ entry }: { entry: Entry }) {
  const { open, setEvents, setDay } = usePortal();
  const { day, start, end, detail, room, id } = entry;

  function remove() {
    setEvents((previous) => previous.filter((item) => item.id !== id));
    open(null);
  }

  return (
    <>
      <p>
        {day} maja, {start}–{end}
        <br />
        {detail}
      </p>
      {id ? (
        <button className={chip} onClick={remove}>
          Usuń własne wydarzenie
        </button>
      ) : room !== undefined ? (
        <Link className={primaryButton} href={`/courses#room-${room}`}>
          Otwórz pokój
        </Link>
      ) : (
        <Link
          className={primaryButton}
          href="/calendar"
          onClick={() => setDay(day)}
        >
          Otwórz kalendarz
        </Link>
      )}
    </>
  );
}

function Agenda({ entries }: { entries: Entry[] }) {
  const { open } = usePortal();
  const next = entries.find(
    (entry) => entry.day === today && entry.start >= clock,
  );
  if (!entries.length)
    return <p className="py-6 text-dim">Brak wydarzeń na ten dzień.</p>;
  return entries.map((entry) => {
    const { day, start, end, name, detail, room, id } = entry;
    const past = day < today || (day === today && end <= clock);
    const upcoming = entry === next;
    return (
      <button
        key={id ?? `${day}-${start}`}
        onClick={() =>
          open({ title: name, body: <EventDetails entry={entry} /> })
        }
        className={cn(
          row,
          "min-h-[77px] gap-[15px] compact:min-h-[70px] compact:gap-[9px] short:min-h-[66px] mobile:text-[14px]",
          past && "opacity-[0.68]",
          upcoming &&
            "-mx-[9px] my-1.5 w-[calc(100%+18px)] rounded-[17px] border border-accent/26 bg-[linear-gradient(95deg,var(--active),#ffffff0d)] py-3.5 pr-3 pl-[13px] shadow-[inset_0_1px_0_#ffffff47] last:border hover:rounded-[17px] hover:bg-transparent hover:shadow-[0_0_0_1px_var(--accent)]",
        )}
      >
        <time className="w-[49px] flex-none font-[570] tabular-nums mobile:w-[42px]">
          {start}
          <small>{end}</small>
        </time>
        <span
          className={cn(
            "min-w-0 flex-1 border-l-[3px] pl-3.5 compact:pl-[9px] mobile:pl-[7px]",
            upcoming ? "border-accent" : "border-(--tone)",
          )}
          style={
            {
              "--tone": room === undefined ? "#e4a462" : rooms[room].tone,
            } as React.CSSProperties
          }
        >
          <b>{name}</b>
          <small>{detail}</small>
        </span>
        {upcoming ? (
          <strong className="rounded-2xl bg-active px-2.5 py-[5px] text-[13px] font-semibold whitespace-nowrap text-accent compact:px-1.5 compact:py-1 compact:text-[12px] mobile:w-10 mobile:bg-transparent mobile:p-0 mobile:text-[11px] mobile:whitespace-normal">
            Za {minutes(start) - minutes(clock)} min
          </strong>
        ) : past ? (
          <Check />
        ) : null}
      </button>
    );
  });
}

function Deadlines() {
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
          <button
            key={name}
            aria-pressed={checked}
            className={cn(row, checked && "opacity-82 [&_svg]:text-accent")}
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
          </button>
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

export default function Dashboard({ home = true }: { home?: boolean }) {
  const { events, day, setDay, open } = usePortal();
  const selected = home ? today : day;
  const entries = events
    .filter((entry) => entry.day === selected)
    .sort((first, second) => first.start.localeCompare(second.start));
  return (
    <>
      <div className={cn(heading, "flex items-center gap-2.5")}>
        <div className="min-w-0 flex-1">
          <h1>{dateLabel(selected)}</h1>
          {home && (
            <div className="mt-2 flex items-center gap-2 text-[14px] text-dim compact:text-[13px] mobile:text-[12px]">
              <Clock3 className="w-4 mobile:hidden" />
              {clock}
              <span className="size-[3px] rounded-full bg-current" />
              Pozostałe wydarzenia:{" "}
              {entries.filter((entry) => entry.end > clock).length}
            </div>
          )}
        </div>
        <button
          className={cn(primaryButton, "mobile:p-[9px]")}
          aria-label="Dodaj wydarzenie"
          onClick={() =>
            open({
              title: "Nowe wydarzenie",
              body: <CreateEvent day={selected} />,
            })
          }
        >
          <Plus />
          <span className="mobile:hidden">Wydarzenie</span>
        </button>
      </div>
      {home ? (
        <>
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
              <Agenda entries={entries} />
            </div>
            <Deadlines />
          </div>
          <div className="mt-[21px] flex flex-wrap items-center gap-3.5 border-t border-rule pt-[15px] compact:mt-3 compact:gap-[9px] compact:pt-3 short:mt-2.5 short:pt-2.5 mobile:hidden expanded:[@media(height>760px)]:hidden">
            <b>Ostatnie pokoje</b>
            <Shortcuts />
          </div>
        </>
      ) : (
        <>
          <select
            className={field}
            aria-label="Dzień"
            value={day}
            onChange={(event) => setDay(Number(event.target.value))}
          >
            <DayOptions />
          </select>
          <Agenda entries={entries} />
        </>
      )}
    </>
  );
}
