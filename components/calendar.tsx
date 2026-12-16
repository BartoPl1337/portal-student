"use client";

import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ListFilter,
  ZoomIn,
  Scan,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  EventCalendar,
  TimeGrid,
  DayGrid,
  Interaction,
  type Calendar as EC,
} from "@event-calendar/react";
import "@event-calendar/react/index.css";
import "./calendar.css";
import { cn } from "@/lib/utils";
import {
  calendarRange,
  timeAt,
  categories,
  category,
  linkedEvents,
  eventId,
  monthStart,
} from "./calendar-layout";
import { EventForm } from "./event-form";
import {
  addDays,
  dateLabel,
  formatDate,
  rooms,
  weekOf,
  type Entry,
} from "./portal-data";
import { toast } from "sonner";
import { CalendarDetails, CalendarLegend, Marker } from "./calendar-details";
import { chip, iconButton, primaryButton } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

const mobileQuery = "(width < 850px)";
function subscribeMobile(refresh: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", refresh);
  return () => media.removeEventListener("change", refresh);
}

// EventCalendar returns local Date objects; the portal stores wall-clock times.
function localDay(value: Date) {
  return [
    value.getFullYear().toString().padStart(4, "0"),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}
function withinDay({ event }: EC.EventDropInfo | EC.EventResizeInfo) {
  return localDay(event.start) === localDay(event.end);
}

export default function Calendar() {
  const { events, updateEvent, day, setDay, open, today, clock } = usePortal();
  const [view, setView] = useState("Tydzień");
  const [selected, select] = useState("");
  const [filters, showFilters] = useState(false);
  const [hidden, hide] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [height, setHeight] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setHeight(entry.contentRect.height),
    );
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, []);
  const side = useRef<HTMLElement>(null);
  const weekly = view === "Tydzień";
  const monthly = view === "Miesiąc";
  const week = weekOf(day);

  const visible = events.filter(
    (item) => !hidden.includes(category(item).name),
  );
  const mobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(mobileQuery).matches,
    () => false,
  );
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
  function navigate(offset: number) {
    setDay(
      monthly
        ? monthStart(day, offset)
        : addDays(day, offset * (weekly ? 7 : 1)),
    );
    select("");
  }
  function inspect(entry: Entry) {
    select(eventId(entry));
    if (!side.current?.offsetWidth)
      open({
        title: "Szczegóły",
        body: <CalendarDetails id={eventId(entry)} />,
      });
  }
  const firstVisible = Math.min(week.indexOf(day), 5);
  const dates = !weekly
    ? [day]
    : mobile
      ? week.slice(firstVisible, firstVisible + 2)
      : week;
  const hiddenDays = week.flatMap((date, index) =>
    dates.includes(date) ? [] : [((index + 1) % 7) as EC.dayOfWeek],
  );
  const entries = visible.filter((entry) =>
    monthly
      ? entry.day.slice(0, 7) === day.slice(0, 7) || eventId(entry) === selected
      : dates.includes(entry.day),
  );
  const fit = !mobile && !zoomed;
  const range = calendarRange(entries, fit);
  const fittedHour = Math.floor(height / (range.end - range.start));
  const hourHeight = mobile
    ? 51
    : fit
      ? Math.max(18, fittedHour)
      : Math.max(82, fittedHour * 1.5);
  const zoomLabel = zoomed ? "Dopasuj do ekranu" : "Powiększ siatkę";
  const panelLabel = collapsed
    ? "Pokaż panel szczegółów"
    : "Ukryj panel szczegółów";
  const active =
    entries.find((item) => eventId(item) === selected) ??
    entries.find((item) => item.day === day && item.start >= clock) ??
    entries.find((item) => item.day === day) ??
    entries[0];
  function change({ event }: EC.EventDropInfo | EC.EventResizeInfo) {
    const start = event.start.toTimeString().slice(0, 5);
    const end = event.end.toTimeString().slice(0, 5);
    const target = events.find((item) => eventId(item) === event.id);
    if (!target) return;
    void updateEvent(target, {
      day: localDay(event.start),
      start,
      end,
    }).catch(() => toast.error("Nie udało się zaktualizować wydarzenia."));
    select(String(event.id));
  }
  function edit(date: string, minute = 16 * 60) {
    open({
      title: "Nowe wydarzenie",
      body: (
        <EventForm
          day={date}
          start={timeAt(minute)}
          end={timeAt(Math.min(1439, minute + 60))}
        />
      ),
    });
  }
  return (
    <div className="@container flex min-h-0 flex-1 flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-1.5 mobile:gap-0.5 mobile:grid mobile:grid-cols-[1fr_auto_auto_auto_auto]">
        <h1 className="mr-auto text-[25px] mobile:text-[18px] max-[355px]:text-[16px]">
          {title}
        </h1>
        <div className="order-last col-span-full mt-2 flex w-full items-center gap-1 @min-[880px]:order-none @min-[880px]:mt-0 @min-[880px]:mr-auto @min-[880px]:w-auto">
          <div className="flex rounded-xl border border-rule bg-black/10 p-1">
            {["Dzień", "Tydzień", "Miesiąc"].map((label) => (
              <button
                key={label}
                aria-pressed={view === label}
                onClick={() => {
                  setView(label);
                  select("");
                }}
                className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-dim aria-pressed:bg-active aria-pressed:text-accent mobile:px-2"
              >
                {label}
              </button>
            ))}
          </div>
          <button
            aria-label="Filtry"
            aria-expanded={filters}
            onClick={() => showFilters(!filters)}
            className="ml-auto gap-1.5 rounded-xl p-2 text-[13px] aria-expanded:bg-hover [&_svg]:size-4"
          >
            <ListFilter />
            <span className="max-[380px]:hidden">Filtry</span>
            {hidden.length || null}
          </button>
          {!monthly && (
            <button
              aria-label={zoomLabel}
              title={zoomLabel}
              className={cn(
                iconButton,
                "mobile:hidden",
                zoomed && "bg-active text-accent",
              )}
              onClick={() => setZoomed(!zoomed)}
            >
              {zoomed ? <Scan /> : <ZoomIn />}
            </button>
          )}
          <button
            aria-label={panelLabel}
            aria-expanded={!collapsed}
            title={panelLabel}
            className={cn(iconButton, "hidden @min-[900px]:flex")}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <PanelRightOpen /> : <PanelRightClose />}
          </button>
        </div>
        <button
          className={cn(iconButton, "max-[355px]:p-1")}
          aria-label={`Poprzedni ${view.toLowerCase()}`}
          onClick={() => navigate(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          className={cn(chip, "mobile:px-2 mobile:py-2 mobile:text-xs")}
          onClick={() => {
            setDay(today);
            select("");
          }}
        >
          Dziś
        </button>
        <button
          className={cn(iconButton, "max-[355px]:p-1")}
          aria-label={`Następny ${view.toLowerCase()}`}
          onClick={() => navigate(1)}
        >
          <ChevronRight />
        </button>
        <button
          className={cn(primaryButton, "ml-2 mobile:ml-0 mobile:p-2")}
          aria-label="Dodaj wydarzenie"
          onClick={() => edit(day)}
        >
          <Plus />
          <span className="compact:hidden">Wydarzenie</span>
        </button>
      </div>
      {filters && (
        <div className="mb-3 flex flex-wrap gap-3 rounded-xl bg-hover p-3 text-[13px]">
          {categories.map(({ name, color }) => (
            <label key={name} className="flex items-center gap-2">
              <input
                type="checkbox"
                style={{ accentColor: color }}
                checked={!hidden.includes(name)}
                onChange={(e) =>
                  hide(
                    e.target.checked
                      ? hidden.filter((x) => x !== name)
                      : [...hidden, name],
                  )
                }
              />
              {name}
            </label>
          ))}
        </div>
      )}
      <div
        className={cn(
          "grid min-h-0 flex-1 grid-cols-1 gap-4 min-[850px]:grid-rows-[minmax(0,1fr)]",
          !collapsed && "@min-[900px]:grid-cols-[minmax(0,1fr)_26%]",
        )}
      >
        <div className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-rule bg-(--base)/20">
          {!monthly && (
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
          )}
          <div ref={viewport} className="min-h-0 min-[850px]:flex-1">
            <EventCalendar
              className="portal-calendar min-[850px]:h-full"
              plugins={[TimeGrid, DayGrid, Interaction]}
              view={
                monthly
                  ? "dayGridMonth"
                  : weekly
                    ? "timeGridWeek"
                    : "timeGridDay"
              }
              date={day}
              locale="pl-PL"
              firstDay={1}
              headerToolbar={{ start: "", center: "", end: "" }}
              height={mobile ? "auto" : "100%"}
              dayMaxEvents={monthly && !mobile}
              moreLinkContent={({ num }) => `+${num} więcej`}
              hiddenDays={weekly ? hiddenDays : []}
              highlightedDates={[day]}
              allDaySlot={false}
              slotMinTime={timeAt(range.start * 60)}
              slotMaxTime={timeAt(range.end * 60)}
              slotDuration="01:00"
              slotHeight={hourHeight}
              snapDuration="00:15"
              slotEventOverlap={false}
              editable
              eventDurationEditable={!monthly}
              eventLongPressDelay={300}
              dragConstraint={withinDay}
              resizeConstraint={withinDay}
              eventDrop={change}
              eventResize={change}
              dateClick={({ date }) => {
                if (monthly) {
                  setDay(localDay(date));
                  setView("Dzień");
                  select("");
                } else
                  edit(
                    localDay(date),
                    date.getHours() * 60 + date.getMinutes(),
                  );
              }}
              events={visible.map((item) => ({
                id: eventId(item),
                title: item.name,
                start: item.day + "T" + item.start,
                end: item.day + "T" + item.end,
                editable: item.canEdit !== false,
                textColor: category(item).color,
                backgroundColor: `color-mix(in srgb, ${category(item).color} 19%, var(--base))`,
                classNames: item === active ? ["is-active"] : [],
                extendedProps: { item },
              }))}
              eventClick={({ event }) =>
                inspect(event.extendedProps.item as Entry)
              }
              eventContent={({ event }) => {
                const item = event.extendedProps.item as Entry;
                const hours =
                  (event.end.getTime() - event.start.getTime()) / 3_600_000;
                const tileHeight = hours * hourHeight;
                const links = linkedEvents(item, events);
                const label =
                  weekly &&
                  item.room !== undefined &&
                  item.name === rooms[item.room].name
                    ? rooms[item.room].short
                    : item.name;
                return (
                  <div
                    className="w-full min-w-0 overflow-hidden"
                    aria-label={`${item.name}, ${item.start}–${item.end}, ${item.detail}`}
                  >
                    <div className="flex items-center gap-1">
                      <b className="truncate">{label}</b>
                      {links.slice(0, 2).map((link) => (
                        <Marker key={eventId(link)} entry={link} />
                      ))}
                    </div>
                    {!monthly && tileHeight >= (mobile ? 36 : 33) && (
                      <div className="truncate text-[11px] text-dim">
                        {item.detail.split(" · ").at(-1)}
                      </div>
                    )}
                    {!monthly && !fit && tileHeight >= 53 && (
                      <div className="truncate text-[11px] text-dim">
                        {event.start.toTimeString().slice(0, 5)}–
                        {event.end.toTimeString().slice(0, 5)}
                      </div>
                    )}
                  </div>
                );
              }}
            />
          </div>
        </div>
        <aside
          ref={side}
          className={cn(
            "hidden min-w-0 space-y-2 overflow-y-auto [scrollbar-width:thin]",
            !collapsed && "@min-[900px]:block",
          )}
        >
          <CalendarDetails
            key={active && eventId(active)}
            id={active ? eventId(active) : ""}
          />
          <CalendarLegend />
        </aside>
      </div>
      <div className="mt-3 hidden mobile:block">
        <CalendarLegend />
      </div>
    </div>
  );
}
