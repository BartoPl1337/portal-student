"use client";

import {
  ArrowLeft,
  GraduationCap,
  ChevronDown,
  FileText,
  Megaphone,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tabs } from "radix-ui";
import { useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";
import { usePortal } from "./sidebar-wrapper";
import { addDays, clock, formatDate, rooms, today } from "./portal-data";
import { heading, row } from "./portal-styles";
import { MaterialList } from "./material-list";

const card =
  "gap-4 rounded-[29px] border border-edge bg-[linear-gradient(130deg,var(--active),transparent)] p-[22px] mobile:rounded-[20px] mobile:p-4 [&>svg]:size-[30px] [&>svg]:text-accent";

const latest = rooms
  .flatMap((room, index) => [
    ...(room.announcement
      ? [
          {
            title: room.announcement.title,
            publishedAt: room.announcement.publishedAt,
            course: room.short,
            href: `/courses?room=${index}&tab=announcements`,
            pdf: false,
          },
        ]
      : []),
    ...room.files.map((file) => ({
      title: file.name,
      publishedAt: file.publishedAt,
      course: room.short,
      href: file.href,
      pdf: true,
    })),
  ])
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  .slice(0, 5);

function LatestUpdates() {
  if (!latest.length) return null;
  return (
    <details className="group mb-5 rounded-[18px] border border-rule bg-hover mobile:mb-3">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-[18px] px-4 py-3 font-semibold hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        Najnowsze
        <ChevronDown className="text-accent motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <div className="mx-4 border-t border-rule">
        {latest.map(({ title, publishedAt, course, href, pdf }) => {
          const Icon = pdf ? FileText : Megaphone;
          const content = (
            <>
              <Icon />
              <span className="min-w-0 flex-1">
                <b>{title}</b>
                <small>
                  {course} · {pdf ? "PDF" : "Ogłoszenie"}
                </small>
              </span>
              <time
                className="shrink-0 text-[13px] text-dim"
                dateTime={publishedAt}
              >
                {new Date(publishedAt).toLocaleDateString("pl-PL", {
                  day: "numeric",
                  month: "long",
                })}
              </time>
            </>
          );
          return pdf ? (
            <a
              key={href}
              href={href}
              className={row}
              target="_blank"
              rel="noopener"
            >
              {content}
            </a>
          ) : (
            <Link key={href} href={href} className={row}>
              {content}
            </Link>
          );
        })}
      </div>
    </details>
  );
}

export function RoomList({
  selected,
  showAnnouncement,
}: {
  selected?: string;
  showAnnouncement: boolean;
}) {
  const router = useRouter();
  // Preserve bookmarks from the original anchor-based room list.
  useEffect(() => {
    const match = /^#room-(\d+)$/.exec(location.hash);
    if (!selected && match && rooms[Number(match[1])])
      router.replace(`/courses?room=${Number(match[1])}`);
  }, [router, selected]);

  const room = rooms.find((_, index) => String(index) === selected);
  if (room)
    return (
      <RoomDetails
        key={`${room.name}-${showAnnouncement}`}
        room={room}
        showAnnouncement={showAnnouncement}
      />
    );

  return (
    <>
      <h1 className={heading}>Pokoje</h1>
      <LatestUpdates />
      <div className="@container">
        <div className="grid grid-cols-1 gap-3.5 mobile:gap-2.5 @min-[420px]:grid-cols-2 @min-[640px]:grid-cols-3 @min-[840px]:has-[>:nth-child(4)]:grid-cols-4">
          {rooms.map(({ name, instructor, icon: Icon }, index) => (
            <Link
              key={name}
              href={`/courses?room=${index}`}
              className={cn(
                card,
                "min-h-[138px] flex-col items-start gap-2 rounded-[22px] p-[15px] hover:bg-active mobile:min-h-[112px] mobile:gap-2 mobile:p-3.5 mobile:[&>svg]:size-6",
              )}
            >
              <Icon />
              <b className="text-[17px] leading-[1.2] tracking-tight wrap-anywhere">
                {name}
              </b>
              <small className="mt-auto">{instructor}</small>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

type Room = (typeof rooms)[number];

function UpcomingDeadline({
  room,
  onRead,
}: {
  room: Room;
  onRead: () => void;
}) {
  const { events } = usePortal();
  const notice = room.announcement;
  if (!notice?.eventId) return null;
  const entry = events.find(
    (event) =>
      event.sourceId === notice.eventId &&
      event.room !== undefined &&
      rooms[event.room] === room,
  );
  if (
    !entry ||
    entry.day < today ||
    (entry.day === today && entry.end <= clock)
  )
    return null;
  const when =
    entry.day === today
      ? "Dzisiaj"
      : entry.day === addDays(today, 1)
        ? "Jutro"
        : formatDate(entry.day, { weekday: "long" });
  const [day, month] = formatDate(entry.day, {
    day: "numeric",
    month: "long",
  }).split(" ");
  const detail = entry.detail
    .split(" · ")
    .filter((part) => part !== room.name && part !== room.short)
    .join(" · ");
  return (
    <details
      className="group mb-4 rounded-[17px] border border-rule bg-[linear-gradient(105deg,var(--active),transparent)] mobile:mb-2"
      onToggle={(event) => {
        if (event.currentTarget.open) onRead();
      }}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3.5 rounded-[17px] px-4 py-3.5 hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent mobile:gap-2.5 mobile:p-3 [&::-webkit-details-marker]:hidden">
        <time
          dateTime={entry.day}
          className="flex min-h-12 min-w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-rule bg-active px-1.5 text-[11px] text-accent"
        >
          <strong className="text-xl leading-tight">{day}</strong>
          {month}
        </time>
        <span className="min-w-0 flex-1 wrap-anywhere">
          <b className="text-base tracking-tight mobile:text-sm">
            {when} · {entry.name}
          </b>
          <small className="tabular-nums mobile:text-xs">
            {entry.start}–{entry.end}
            {detail && " · " + detail}
          </small>
        </span>
        <span className="flex items-center gap-2 text-[13px] text-accent mobile:hidden">
          <Megaphone />
          {room.instructor}
        </span>
        <ChevronDown className="text-accent motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <p className="max-w-prose pr-4 pb-4 pl-[74px] text-sm text-dim mobile:px-3">
        {notice.text}
      </p>
    </details>
  );
}

function RoomDetails({
  room,
  showAnnouncement,
}: {
  room: Room;
  showAnnouncement: boolean;
}) {
  const { name, icon: Icon, instructor, group, announcement, grade } = room;
  const { readNotices, setReadNotices, user } = usePortal();
  const noticeKey =
    announcement &&
    [user?.id ?? "guest", name, announcement.publishedAt].join(":");
  const markRead = useCallback(() => {
    if (noticeKey)
      setReadNotices((previous) =>
        previous.includes(noticeKey) ? previous : [...previous, noticeKey],
      );
  }, [noticeKey, setReadNotices]);
  useEffect(() => {
    if (showAnnouncement) markRead();
  }, [showAnnouncement, markRead]);
  return (
    <>
      <Link
        href="/courses"
        className="mb-3 w-fit rounded-lg py-1 text-[13px] text-dim hover:text-ink [&_svg]:size-4"
      >
        <ArrowLeft />
        Wszystkie pokoje
      </Link>
      <div className="mb-4 flex items-center gap-4 mobile:gap-2.5">
        <span className="grid size-[58px] shrink-0 place-items-center rounded-[17px] border border-rule bg-[linear-gradient(135deg,var(--active),transparent)] text-accent mobile:size-11 mobile:rounded-xl">
          <Icon className="size-[30px] mobile:size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-[clamp(26px,2.6vw,36px)] wrap-anywhere mobile:text-[21px]">
            {name}
          </h1>
          <p className="mt-1 text-sm text-dim mobile:text-xs">
            {instructor} · {group}
          </p>
        </div>
      </div>
      <UpcomingDeadline room={room} onRead={markRead} />
      <Tabs.Root
        defaultValue={showAnnouncement ? "Ogłoszenia" : "Materiały"}
        onValueChange={(tab) => {
          if (tab === "Ogłoszenia") markRead();
        }}
      >
        <Tabs.List
          aria-label="Sekcje pokoju"
          className="mb-3.5 flex gap-6 border-b border-rule mobile:justify-between mobile:gap-0 mobile:text-[13px] max-[360px]:text-xs"
        >
          {["Materiały", "Ogłoszenia", "Moje oceny"].map((label) => (
            <Tabs.Trigger
              key={label}
              value={label}
              className="justify-center gap-1.5 border-b-2 border-transparent px-1 py-3 font-semibold text-dim data-[state=active]:border-accent data-[state=active]:text-accent mobile:px-0"
            >
              {label}
              {label === "Ogłoszenia" &&
                noticeKey &&
                !showAnnouncement &&
                !readNotices.includes(noticeKey) && (
                  <span
                    className="size-1.5 rounded-full bg-accent"
                    title="Nowe ogłoszenie"
                  />
                )}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="Materiały">
          <MaterialList room={room} />
        </Tabs.Content>
        <Tabs.Content value="Ogłoszenia">
          {announcement ? (
            <article className="py-2">
              <h2>{announcement.title}</h2>
              <small>
                {instructor} ·{" "}
                <time dateTime={announcement.publishedAt}>
                  {formatDate(announcement.publishedAt.slice(0, 10), {
                    day: "numeric",
                    month: "long",
                  })}
                  , {announcement.publishedAt.slice(11, 16)}
                </time>
              </small>
              <p className="mt-3 max-w-prose">{announcement.text}</p>
            </article>
          ) : (
            <p className="py-3 text-dim">
              W tym pokoju nie ma jeszcze ogłoszeń.
            </p>
          )}
        </Tabs.Content>
        <Tabs.Content value="Moje oceny">
          {grade ? (
            <div className={cn(row, "flex items-center")}>
              <GraduationCap />
              <div className="flex-1">
                <b>{grade.title}</b>
                <small>Ocena prowadzącego</small>
              </div>
              <b className="text-xl tabular-nums text-accent">{grade.value}</b>
            </div>
          ) : (
            <p className="py-3 text-dim">
              Nie masz jeszcze ocen z tego przedmiotu.
            </p>
          )}
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
}
