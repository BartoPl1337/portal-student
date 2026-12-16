"use client";

import {
  ArrowUpRight,
  Check,
  Circle,
  CircleCheck,
  Clock3,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Shortcuts } from "./app-sidebar";
import { EventForm } from "./event-form";
import { Notices } from "./notices";
import { dateLabel, minutes, rooms, type Entry } from "./portal-data";
import {
  chip,
  field,
  heading,
  newsSpacing,
  primaryButton,
  row,
  sectionHeader,
} from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

const sectionLink =
  "rounded-[9px] p-[7px] text-[13px] text-accent mobile:text-[12px] [&_svg]:size-4";

function EventDetails({ entry }: { entry: Entry }) {
  const { open, removeEvent, setDay } = usePortal();
  const { day, start, end, detail, room, courseId, isPersonal, canEdit } =
    entry;

  async function remove() {
    try {
      await removeEvent(entry);
      open(null);
    } catch {
      toast.error("Nie udało się usunąć wydarzenia.");
    }
  }

  const roomHref = courseId
    ? `/courses?room=${courseId}`
    : room !== undefined
      ? `/courses?room=${room}`
      : null;

  return (
    <>
      <p>
        {dateLabel(day)}, {start}–{end}
        <br />
        {detail}
      </p>
      <div className="flex flex-wrap gap-2">
        {(isPersonal || canEdit) && (
          <button className={chip} onClick={() => void remove()}>
            Usuń wydarzenie
          </button>
        )}
        {roomHref ? (
          <Link className={primaryButton} href={roomHref}>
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
      </div>
    </>
  );
}

function AddTaskForm({ defaultDay }: { defaultDay: string }) {
  const { createTask, open, isLive } = usePortal();
  const [title, setTitle] = useState("");
  const [courseLabel, setCourseLabel] = useState("");
  const [dueDay, setDueDay] = useState(defaultDay);
  const [isUrgent, setIsUrgent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      toast.error("Podaj nazwę terminu.");
      return;
    }
    setBusy(true);
    try {
      await createTask({ title, courseLabel, dueDay, isUrgent });
      open(null);
    } catch {
      toast.error("Nie udało się dodać terminu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void onSubmit(e)}>
      <label className="text-sm">
        Nazwa
        <input
          autoFocus
          required
          maxLength={100}
          className={cn(field, "mt-1")}
          placeholder="Np. Kolokwium z baz danych"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Przedmiot (opcjonalnie)
        <input
          maxLength={60}
          className={cn(field, "mt-1")}
          placeholder="Np. Algorytmy"
          value={courseLabel}
          onChange={(e) => setCourseLabel(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Termin
        <input
          type="date"
          required
          className={cn(field, "mt-1")}
          value={dueDay}
          onChange={(e) => setDueDay(e.target.value)}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isUrgent}
          onChange={(e) => setIsUrgent(e.target.checked)}
        />
        Oznacz jako pilne
      </label>
      <small>
        {isLive
          ? "Termin zapisze się na Twoim koncie."
          : "Tryb demo · zmiana lokalna w tej sesji."}
      </small>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Dodawanie…" : "Dodaj termin"}
      </button>
    </form>
  );
}

function Agenda({ entries }: { entries: Entry[] }) {
  const { open, today, clock } = usePortal();
  const ongoing = entries.find(
    (entry) => entry.day === today && entry.start <= clock && entry.end > clock,
  );
  const next = entries.find(
    (entry) => entry.day === today && entry.start > clock,
  );
  if (!entries.length)
    return <p className="py-6 text-dim">Brak wydarzeń na ten dzień.</p>;
  return entries.map((entry, index) => {
    const { day, start, end, name, detail, room, courseTone, id, convexId } =
      entry;
    const past = day < today || (day === today && end <= clock);
    const activeNow = entry === ongoing;
    const upcoming = !ongoing && entry === next;
    const highlighted = activeNow || upcoming;
    const tone =
      courseTone ?? (room === undefined ? "#e4a462" : rooms[room].tone);
    const deltaMinutes = minutes(start) - minutes(clock);
    const countdown =
      deltaMinutes >= 60
        ? `Za ${Math.floor(deltaMinutes / 60)} h ${deltaMinutes % 60 ? `${deltaMinutes % 60} min` : ""}`.trim()
        : `Za ${deltaMinutes} min`;

    return (
      <button
        key={convexId ?? id ?? index}
        onClick={() =>
          open({ title: name, body: <EventDetails entry={entry} /> })
        }
        className={cn(
          row,
          "min-h-[77px] gap-[15px] compact:min-h-[70px] compact:gap-[9px] short:min-h-[66px] mobile:text-[14px]",
          past && "opacity-[0.68]",
          highlighted &&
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
            highlighted ? "border-accent" : "border-(--tone)",
          )}
          style={
            {
              "--tone": tone,
            } as React.CSSProperties
          }
        >
          <b>{name}</b>
          <small>{detail}</small>
        </span>
        {activeNow ? (
          <strong className="rounded-2xl bg-active px-2.5 py-[5px] text-[13px] font-semibold whitespace-nowrap text-accent compact:px-1.5 compact:py-1 compact:text-[12px]">
            Trwa teraz
          </strong>
        ) : upcoming ? (
          <strong className="rounded-2xl bg-active px-2.5 py-[5px] text-[13px] font-semibold whitespace-nowrap text-accent compact:px-1.5 compact:py-1 compact:text-[12px] mobile:w-10 mobile:bg-transparent mobile:p-0 mobile:text-[11px] mobile:whitespace-normal">
            {countdown}
          </strong>
        ) : past ? (
          <Check />
        ) : null}
      </button>
    );
  });
}

function Deadlines() {
  const { tasks, toggleTask, open, today } = usePortal();
  const completedCount = tasks.filter((task) => task.isCompleted).length;

  return (
    <div>
      <div className={sectionHeader}>
        <h2>Terminy</h2>
        <div className="flex items-center gap-2">
          <small aria-live="polite">
            {completedCount} z {tasks.length} ukończone
          </small>
          <button
            className={sectionLink}
            aria-label="Dodaj termin"
            onClick={() =>
              open({
                title: "Nowy termin",
                body: <AddTaskForm defaultDay={today} />,
              })
            }
          >
            <Plus />
          </button>
        </div>
      </div>
      {!tasks.length && (
        <p className="py-3 text-sm text-dim">Brak zaplanowanych terminów.</p>
      )}
      {tasks.map((task) => {
        const checked = task.isCompleted;
        return (
          <button
            key={task.id}
            aria-pressed={checked}
            className={cn(row, checked && "opacity-82 [&_svg]:text-accent")}
            onClick={() => {
              void toggleTask(task).catch(() =>
                toast.error("Nie udało się zaktualizować terminu."),
              );
            }}
          >
            {checked ? <CircleCheck /> : <Circle />}
            <span
              className={cn(
                "min-w-0 flex-1",
                checked && "line-through opacity-60",
              )}
            >
              <b>{task.title}</b>
              <small>{task.courseLabel}</small>
            </span>
            <span
              className={
                task.isUrgent
                  ? "text-[13px] font-semibold whitespace-nowrap text-urgent"
                  : "text-[13px] whitespace-nowrap text-dim"
              }
            >
              {task.dueLabel}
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
        <Notices limit={3} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { events, setDay, open, today, clock, isDemo } = usePortal();

  const entries = events
    .filter((entry) => entry.day === today)
    .sort((first, second) => first.start.localeCompare(second.start));

  return (
    <>
      <div className={cn(heading, "flex items-center gap-2.5")}>
        <div className="min-w-0 flex-1">
          <h1>{dateLabel(today)}</h1>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-[14px] text-dim compact:text-[13px] mobile:text-[12px]">
            <Clock3 className="w-4 mobile:hidden" />
            {clock}
            <span className="size-[3px] rounded-full bg-current" />
            Pozostałe wydarzenia:{" "}
            {entries.filter((entry) => entry.end > clock).length}
            {isDemo && (
              <>
                <span className="size-[3px] rounded-full bg-current" />
                <Link href="/login" className="text-accent hover:underline">
                  Tryb demo · Zaloguj się
                </Link>
              </>
            )}
          </div>
        </div>
        <button
          className={cn(primaryButton, "mobile:p-[9px]")}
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
        </button>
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
          <Agenda entries={entries} />
        </div>
        <Deadlines />
      </div>
      <div className="mt-[21px] flex flex-wrap items-center gap-3.5 border-t border-rule pt-[15px] compact:mt-3 compact:gap-[9px] compact:pt-3 short:mt-2.5 short:pt-2.5 mobile:hidden expanded:[@media(height>760px)]:hidden">
        <b>Ostatnie pokoje</b>
        <Shortcuts />
      </div>
    </>
  );
}
