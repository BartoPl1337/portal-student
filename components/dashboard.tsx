"use client";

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
      className="form"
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
          autoFocus
          name="name"
          required
          maxLength={65}
          placeholder="Np. Nauka do kolokwium"
        />
      </label>
      <label>
        Dzień
        <select name="day" defaultValue={day}>
          <DayOptions />
        </select>
      </label>
      <div className="line">
        <label>
          Od
          <input type="time" required name="start" defaultValue="16:00" />
        </label>
        <label>
          Do
          <input type="time" required name="end" defaultValue="16:45" />
        </label>
      </div>
      <small role="alert">
        {error || "Wydarzenie będzie widoczne do odświeżenia strony."}
      </small>
      <button className="pill">Dodaj do kalendarza</button>
    </form>
  );
}

function Agenda({ entries }: { entries: Entry[] }) {
  const { open, setEvents, setDay } = usePortal();
  const next = entries.find(
    (entry) => entry.day === today && entry.start >= clock,
  );
  if (!entries.length)
    return <p className="empty">Brak wydarzeń na ten dzień.</p>;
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
                className="chip"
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
              <Link className="pill" href={`/courses#room-${room}`}>
                Otwórz pokój
              </Link>
            ) : (
              <Link
                className="pill"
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
        className={`row event ${past ? "past" : upcoming ? "next" : ""}`}
      >
        <time>
          {start}
          <small>{end}</small>
        </time>
        <span
          className="fill"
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
          <strong>Za {minutes(start) - minutes(clock)} min</strong>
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
      className="row"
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
      <div className="section">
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
            className={checked ? "row done" : "row"}
            onClick={() =>
              setDone(
                checked
                  ? done.filter((item) => item !== name)
                  : [...done, name],
              )
            }
          >
            {checked ? <CircleCheck /> : <Circle />}
            <span className="fill">
              <b>{name}</b>
              <small>{course}</small>
            </span>
            <span className={index === 0 ? "urgent" : ""}>{date}</span>
          </button>
        );
      })}
      <div className="news">
        <div className="section">
          <h2>Ogłoszenia</h2>
          <Link href="/announcements">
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
        <div className="news">
          <Notices />
        </div>
      );
    case "/courses":
    case "/materials":
      return rooms.map(({ name, icon: Icon, files }, index) => (
        <section className="room-preview" id={`room-${index}`} key={name}>
          <h2 className="line">
            <Icon />
            {name}
          </h2>
          <p>{files.join(" · ")}</p>
        </section>
      ));
    case "/profile":
      return (
        <>
          <h2>{user?.name || "Jan Kowalski"}</h2>
          <small>{user?.email || "Informatyka · Grupa 2"}</small>
          <Link className="row" href="/settings">
            Ustawienia
          </Link>
          {user ? (
            <button
              className="row"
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
            <Link className="row" href="/login">
              Zaloguj się
            </Link>
          )}
        </>
      );
    case "/settings":
      return (
        <button className="row" onClick={customize}>
          <SlidersHorizontal />
          Wygląd i nawigacja
        </button>
      );
    default:
      return (
        <>
          <p className="empty">Ten moduł nie jest jeszcze dostępny.</p>
          <Link className="chip" href="/">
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
        <h1 className="heading">
          {navigation.find((item) => item.href === path)?.label}
        </h1>
        <Preview path={path} />
      </>
    );
  return (
    <>
      <div className="line heading">
        <div className="fill">
          <h1>{dateLabel(selected)}</h1>
          {home && (
            <div className="subtitle">
              <Clock3 />
              {clock}
              <span />
              Pozostałe wydarzenia:{" "}
              {entries.filter((entry) => entry.end > clock).length}
            </div>
          )}
        </div>
        <button
          className="pill"
          aria-label="Dodaj wydarzenie"
          onClick={() =>
            open({
              title: "Nowe wydarzenie",
              body: <CreateEvent day={selected} />,
            })
          }
        >
          <Plus />
          <span className="addtext">Wydarzenie</span>
        </button>
      </div>
      {home ? (
        <>
          <div className="grid">
            <div>
              <div className="section">
                <h2>Plan dnia</h2>
                <Link href="/calendar" onClick={() => setDay(today)}>
                  Kalendarz
                  <ArrowUpRight />
                </Link>
              </div>
              <Agenda entries={entries} />
            </div>
            <Deadlines />
          </div>
          <div className="shelf">
            <b>Ostatnie pokoje</b>
            <Shortcuts />
          </div>
        </>
      ) : (
        <>
          <select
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
