"use client";

import {
  row,
  field,
  chip,
  primaryButton,
  sectionHeader,
} from "./portal-styles";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Circle,
  CircleCheck,
  Clock3,
  LogOut,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Shortcuts } from "./app-sidebar";
import {
  dateLabel,
  navigation,
  news,
  rooms,
  tasks,
  weekdays,
  type Entry,
} from "./portal-data";
import { usePortal } from "./sidebar-wrapper";

const heading = "mb-[25px] compact:mb-[18px] short:mb-[18px]";
const sectionLink =
  "rounded-[9px] p-[7px] text-[13px] text-accent mobile:text-[12px] [&_svg]:size-4";
const newsSpacing = "mt-[27px] compact:mt-[18px] short:mt-3.5";
const eventField = cn(field, "mt-[5px]");

const today = 12;
const clock = "09:55";
function minutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function DayOptions() {
  return weekdays.map((name, index) => (
    <option key={name} value={index + 11}>
      {dateLabel(index + 11)}
    </option>
  ));
}

function CreateEvent({ day }: { day: number }) {
  const { setEvents, setDay, open } = usePortal();
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      className="flex flex-col gap-3.5 [&_label]:min-w-0 [&_label]:flex-1 [&_label]:text-[14px]"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const name = String(data.get("name")).trim();
        const start = String(data.get("start"));
        const end = String(data.get("end"));
        const selected = Number(data.get("day"));
        if (!name) return setError("Podaj nazwę wydarzenia.");
        if (end <= start)
          return setError("Koniec musi być później niż początek.");
        const entry = {
          id: crypto.randomUUID(),
          day: selected,
          start,
          end,
          name,
          detail: "Własne wydarzenie",
        };
        setEvents((previous) => [...previous, entry]);
        setDay(selected);
        open(null);
        if (selected !== today) router.push("/calendar");
      }}
    >
      <label>
        Nazwa
        <input
          className={eventField}
          autoFocus
          name="name"
          required
          maxLength={65}
          placeholder="Np. Nauka do kolokwium"
        />
      </label>
      <label>
        Dzień
        <select className={eventField} name="day" defaultValue={day}>
          <DayOptions />
        </select>
      </label>
      <div className="flex items-center gap-2.5">
        <label>
          Od
          <input
            className={eventField}
            type="time"
            required
            name="start"
            defaultValue="16:00"
          />
        </label>
        <label>
          Do
          <input
            className={eventField}
            type="time"
            required
            name="end"
            defaultValue="16:45"
          />
        </label>
      </div>
      <small role="alert">
        {error || "Wydarzenie będzie widoczne do odświeżenia strony."}
      </small>
      <button className={cn(primaryButton, "mt-1.5")}>
        Dodaj do kalendarza
      </button>
    </form>
  );
}

function Agenda({ entries }: { entries: Entry[] }) {
  const { open, setEvents, setDay } = usePortal();
  const next = entries.find(
    (entry) => entry.day === today && entry.start >= clock,
  );
  if (!entries.length)
    return <p className="py-6 text-dim">Brak wydarzeń na ten dzień.</p>;
  return entries.map((entry) => {
    const { day, start, end, name, detail, room, id } = entry;
    const past = day < today || (day === today && end <= clock);
    const upcoming = entry === next;
    function show() {
      open({
        title: name,
        body: (
          <>
            <p>
              {day} maja, {start}–{end}
              <br />
              {detail}
            </p>
            {id ? (
              <button
                className={chip}
                onClick={() => {
                  setEvents((previous) =>
                    previous.filter((item) => item.id !== id),
                  );
                  open(null);
                }}
              >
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
        ),
      });
    }
    return (
      <button
        key={id ?? `${day}-${start}`}
        onClick={show}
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

function Notices() {
  const { notice } = usePortal();
  return news.map((item, index) => (
    <button
      id={`news-${index}`}
      key={item[0]}
      className={cn(
        row,
        "min-h-[47px] justify-between text-[14px] compact:min-h-[42px] short:min-h-10",
      )}
      onClick={() => notice(item)}
    >
      {item[0]}
      <ChevronRight />
    </button>
  ));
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
      {tasks.map(([name, course, date], index) => {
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
                index === 0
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

function Preview({ path }: { path: string }) {
  const { customize, user } = usePortal();
  switch (path) {
    case "/announcements":
      return (
        <div className={newsSpacing}>
          <Notices />
        </div>
      );
    case "/courses":
    case "/materials":
      return rooms.map(({ name, icon: Icon, files }, index) => (
        <section
          className="rounded-[17px] p-[18px] target:bg-active"
          id={`room-${index}`}
          key={name}
        >
          <h2 className="flex items-center gap-2.5">
            <Icon />
            {name}
          </h2>
          <p className="mt-2 text-dim">{files.join(" · ")}</p>
        </section>
      ));
    case "/profile":
      return (
        <>
          <h2>{user?.name || "Jan Kowalski"}</h2>
          <small>{user?.email || "Informatyka · Grupa 2"}</small>
          <Link className={row} href="/settings">
            Ustawienia
          </Link>
          {user ? (
            <button
              className={row}
              onClick={() =>
                authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => window.location.assign("/login"),
                  },
                })
              }
            >
              <LogOut />
              Wyloguj się
            </button>
          ) : (
            <Link className={row} href="/login">
              Zaloguj się
            </Link>
          )}
        </>
      );
    case "/settings":
      return (
        <button className={row} onClick={customize}>
          <SlidersHorizontal />
          Wygląd i nawigacja
        </button>
      );
    default:
      return (
        <>
          <p className="py-6 text-dim">Ten moduł nie jest jeszcze dostępny.</p>
          <Link className={chip} href="/">
            Wróć do planu dnia
          </Link>
        </>
      );
  }
}

export default function Dashboard() {
  const path = usePathname();
  const { events, day, setDay, open } = usePortal();
  const home = path === "/";
  const selected = home ? today : day;
  const entries = events
    .filter((entry) => entry.day === selected)
    .sort((first, second) => first.start.localeCompare(second.start));
  if (!home && path !== "/calendar")
    return (
      <>
        <h1 className={heading}>
          {navigation.find((item) => item.href === path)?.label}
        </h1>
        <Preview path={path} />
      </>
    );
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
