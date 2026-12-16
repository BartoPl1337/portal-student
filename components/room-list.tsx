"use client";

import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  ChevronDown,
  FileText,
  GraduationCap,
  Megaphone,
  Plus,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tabs } from "radix-ui";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatShortDate, formatTimestamp } from "@/lib/date-time";
import { maxUploadBytes, uploadFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { CourseIcon } from "./course-icon";
import { LiveMaterialList, MaterialList } from "./material-list";
import { addDays, formatDate, rooms } from "./portal-data";
import { chip, field, heading, primaryButton, row } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

const card =
  "gap-4 rounded-[29px] border border-edge bg-[linear-gradient(130deg,var(--active),transparent)] p-[22px] mobile:rounded-[20px] mobile:p-4 [&>svg]:size-[30px] [&>svg]:text-accent";

const demoLatest = rooms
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

function UploadCourseResourceForm({
  courseId,
  onDone,
}: {
  courseId: Id<"courses">;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      toast.error("Wybierz plik do przesłania.");
      return;
    }
    if (file.size > maxUploadBytes) {
      toast.error("Plik przekracza limit 25 MB.");
      return;
    }
    setBusy(true);
    try {
      await uploadFile(file, {
        courseId,
        title: title.trim() || file.name,
        description: description.trim() || "Materiał dydaktyczny",
      });
      toast.success("Dodano materiał do pokoju.");
      onDone();
    } catch {
      toast.error("Nie udało się dodać materiału.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Plik (maks. 25 MB)
        <input
          required
          type="file"
          className={`${field} mt-1`}
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null;
            setFile(picked);
            if (picked && !title) setTitle(picked.name);
          }}
        />
      </label>
      <label className="text-sm">
        Tytuł materiału
        <input
          required
          maxLength={120}
          className={`${field} mt-1`}
          placeholder="Np. Wykład 7 – Grafy.pdf"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Opis
        <input
          maxLength={300}
          className={`${field} mt-1`}
          placeholder="Np. Slajdy i zadania"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        <Upload />
        {busy ? "Przesyłanie…" : "Dodaj materiał"}
      </button>
    </form>
  );
}

function CreateCourseAnnouncementForm({
  courseId,
  onDone,
}: {
  courseId: Id<"courses">;
  onDone: () => void;
}) {
  const createAnnouncement = useMutation(api.announcements.create);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await createAnnouncement({
        courseId,
        title: title.trim(),
        content: content.trim(),
      });
      toast.success("Opublikowano ogłoszenie w pokoju.");
      onDone();
    } catch {
      toast.error("Nie udało się dodać ogłoszenia.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Tytuł
        <input
          autoFocus
          required
          maxLength={140}
          className={`${field} mt-1`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Treść
        <textarea
          required
          rows={4}
          maxLength={3000}
          className={`${field} mt-1`}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Publikowanie…" : "Opublikuj"}
      </button>
    </form>
  );
}

function AddGradeForm({
  courseId,
  participants,
  onDone,
}: {
  courseId: Id<"courses">;
  participants: Array<{ userId: string; name: string }>;
  onDone: () => void;
}) {
  const upsertGrade = useMutation(api.grades.upsertGrade);
  const [studentId, setStudentId] = useState(participants[0]?.userId ?? "");
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("5,0");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!studentId) return;
    setBusy(true);
    try {
      await upsertGrade({
        courseId,
        studentId,
        title: title.trim(),
        value: value.trim(),
      });
      toast.success("Zapisano ocenę.");
      onDone();
    } catch {
      toast.error("Nie udało się zapisać oceny.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Student
        <select
          required
          className={`${field} mt-1`}
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
        >
          {participants.map((student) => (
            <option key={student.userId} value={student.userId}>
              {student.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Zaliczenie / zestaw
        <input
          required
          maxLength={100}
          className={`${field} mt-1`}
          placeholder="Np. Kolokwium nr 1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Ocena
        <input
          required
          maxLength={20}
          className={`${field} mt-1`}
          placeholder="Np. 4,5"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Zapisywanie…" : "Wystaw ocenę"}
      </button>
    </form>
  );
}

function CreateCourseForm({ onDone }: { onDone: () => void }) {
  const createCourse = useMutation(api.courses.createCourse);
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await createCourse({
        name: name.trim(),
        shortName: shortName.trim() || undefined,
        description: description.trim(),
      });
      toast.success("Utworzono nowy pokój przedmiotu.");
      onDone();
    } catch {
      toast.error("Nie udało się utworzyć pokoju.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Pełna nazwa przedmiotu
        <input
          autoFocus
          required
          maxLength={100}
          className={`${field} mt-1`}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Skrót (opcjonalnie)
        <input
          maxLength={30}
          className={`${field} mt-1`}
          value={shortName}
          onChange={(e) => setShortName(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Opis
        <textarea
          required
          rows={3}
          maxLength={600}
          className={`${field} mt-1`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Tworzenie…" : "Utwórz pokój"}
      </button>
    </form>
  );
}

function LiveRoomDetails({
  courseId,
  showAnnouncement,
}: {
  courseId: Id<"courses">;
  showAnnouncement: boolean;
}) {
  const { open } = usePortal();
  const details = useQuery(api.courses.getCourseDetails, { courseId });
  const markAsRead = useMutation(api.announcements.markAsRead);

  useEffect(() => {
    if (showAnnouncement && details) {
      for (const item of details.announcements) {
        if (!item.isRead) {
          void markAsRead({ announcementId: item._id }).catch(() => {});
        }
      }
    }
  }, [showAnnouncement, details, markAsRead]);

  if (!details) {
    return <p className="py-4 text-dim">Wczytywanie pokoju…</p>;
  }

  const unreadAnnouncements = details.announcements.filter((a) => !a.isRead);

  return (
    <>
      <Link
        href="/courses"
        className="mb-3 w-fit rounded-lg py-1 text-[13px] text-dim hover:text-ink [&_svg]:size-4"
      >
        <ArrowLeft />
        Wszystkie pokoje
      </Link>
      <div className="mb-4 flex flex-wrap items-center gap-4 mobile:gap-2.5">
        <span className="grid size-[58px] shrink-0 place-items-center rounded-[17px] border border-rule bg-[linear-gradient(135deg,var(--active),transparent)] text-accent mobile:size-11 mobile:rounded-xl">
          <CourseIcon
            name={details.icon}
            className="size-[30px] mobile:size-6"
          />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[clamp(26px,2.6vw,36px)] wrap-anywhere mobile:text-[21px]">
            {details.name}
          </h1>
          <p className="mt-1 text-sm text-dim mobile:text-xs">
            {details.instructor} · {details.group} · {details.participantsCount}{" "}
            uczestników
          </p>
        </div>
        {details.canManage && (
          <div className="flex flex-wrap gap-2">
            <button
              className={chip}
              onClick={() =>
                open({
                  title: "Dodaj materiał",
                  body: (
                    <UploadCourseResourceForm
                      courseId={details._id}
                      onDone={() => open(null)}
                    />
                  ),
                })
              }
            >
              <Upload />
              Materiał
            </button>
            <button
              className={chip}
              onClick={() =>
                open({
                  title: "Nowe ogłoszenie",
                  body: (
                    <CreateCourseAnnouncementForm
                      courseId={details._id}
                      onDone={() => open(null)}
                    />
                  ),
                })
              }
            >
              <Megaphone />
              Ogłoszenie
            </button>
            {details.participants.length > 0 && (
              <button
                className={chip}
                onClick={() =>
                  open({
                    title: "Wystaw ocenę",
                    body: (
                      <AddGradeForm
                        courseId={details._id}
                        participants={details.participants}
                        onDone={() => open(null)}
                      />
                    ),
                  })
                }
              >
                <GraduationCap />
                Ocena
              </button>
            )}
          </div>
        )}
      </div>

      <Tabs.Root
        defaultValue={showAnnouncement ? "Ogłoszenia" : "Materiały"}
        onValueChange={(tab) => {
          if (tab === "Ogłoszenia") {
            for (const item of unreadAnnouncements) {
              void markAsRead({ announcementId: item._id }).catch(() => {});
            }
          }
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
              {label === "Ogłoszenia" && unreadAnnouncements.length > 0 && (
                <span
                  className="size-1.5 rounded-full bg-accent"
                  title="Nowe ogłoszenie"
                />
              )}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="Materiały">
          <LiveMaterialList
            items={details.resources}
            courseName={details.name}
            inRoom
          />
        </Tabs.Content>
        <Tabs.Content value="Ogłoszenia">
          {details.announcements.length ? (
            <div className="divide-y divide-rule">
              {details.announcements.map((item) => (
                <article key={item._id} className="py-3">
                  <h2>{item.title}</h2>
                  <small>
                    {item.author} · {formatTimestamp(item.publishedAt)}
                  </small>
                  <p className="mt-2 max-w-prose">{item.content}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="py-3 text-dim">
              W tym pokoju nie ma jeszcze ogłoszeń.
            </p>
          )}
        </Tabs.Content>
        <Tabs.Content value="Moje oceny">
          {details.grades.length ? (
            details.grades.map((grade) => (
              <div key={grade._id} className={cn(row, "flex items-center")}>
                <GraduationCap />
                <div className="flex-1">
                  <b>{grade.title}</b>
                  <small>
                    {grade.comment || "Ocena prowadzącego"} ·{" "}
                    {formatShortDate(grade.updatedAt)}
                  </small>
                </div>
                <b className="text-xl tabular-nums text-accent">{grade.value}</b>
              </div>
            ))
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

function LiveRoomList({
  selected,
  showAnnouncement,
}: {
  selected?: string;
  showAnnouncement: boolean;
}) {
  const { open } = usePortal();
  const data = useQuery(api.courses.listMyCourses, {});

  if (!data) {
    return (
      <>
        <h1 className={heading}>Pokoje</h1>
        <p className="py-4 text-dim">Wczytywanie przedmiotów…</p>
      </>
    );
  }

  const matchedCourse = selected
    ? (data.courses.find((course) => course._id === selected) ??
      data.courses[Number(selected)])
    : undefined;

  if (matchedCourse) {
    return (
      <LiveRoomDetails
        key={`${matchedCourse._id}-${showAnnouncement}`}
        courseId={matchedCourse._id}
        showAnnouncement={showAnnouncement}
      />
    );
  }

  return (
    <>
      <div className={cn(heading, "flex items-center justify-between gap-2.5")}>
        <h1>Pokoje</h1>
        {data.canCreateCourse && (
          <button
            className={primaryButton}
            onClick={() =>
              open({
                title: "Nowy pokój przedmiotu",
                body: <CreateCourseForm onDone={() => open(null)} />,
              })
            }
          >
            <Plus />
            <span className="mobile:hidden">Nowy pokój</span>
          </button>
        )}
      </div>
      {data.latestUpdates.length > 0 && (
        <details className="group mb-5 rounded-[18px] border border-rule bg-hover mobile:mb-3">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-[18px] px-4 py-3 font-semibold hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            Najnowsze
            <ChevronDown className="text-accent motion-safe:transition-transform group-open:rotate-180" />
          </summary>
          <div className="mx-4 border-t border-rule">
            {data.latestUpdates.map((item) => {
              const Icon = item.pdf ? FileText : Megaphone;
              const content = (
                <>
                  <Icon />
                  <span className="min-w-0 flex-1">
                    <b>{item.title}</b>
                    <small>
                      {item.courseShortName} ·{" "}
                      {item.pdf ? "Plik" : "Ogłoszenie"}
                    </small>
                  </span>
                  <time
                    className="shrink-0 text-[13px] text-dim"
                    dateTime={new Date(item.publishedAt).toISOString()}
                  >
                    {formatShortDate(item.publishedAt)}
                  </time>
                </>
              );
              return item.pdf ? (
                <a
                  key={item.id}
                  href={item.href}
                  className={row}
                  target="_blank"
                  rel="noopener"
                >
                  {content}
                </a>
              ) : (
                <Link key={item.id} href={item.href} className={row}>
                  {content}
                </Link>
              );
            })}
          </div>
        </details>
      )}
      {!data.courses.length ? (
        <p className="py-4 text-dim">
          Nie jesteś jeszcze zapisany do żadnego przedmiotu.
        </p>
      ) : (
        <div className="@container">
          <div className="grid grid-cols-1 gap-3.5 mobile:gap-2.5 @min-[420px]:grid-cols-2 @min-[640px]:grid-cols-3 @min-[840px]:has-[>:nth-child(4)]:grid-cols-4">
            {data.courses.map((course) => (
              <Link
                key={course._id}
                href={`/courses?room=${course._id}`}
                className={cn(
                  card,
                  "min-h-[138px] flex-col items-start gap-2 rounded-[22px] p-[15px] hover:bg-active mobile:min-h-[112px] mobile:gap-2 mobile:p-3.5 mobile:[&>svg]:size-6",
                )}
              >
                <CourseIcon name={course.icon} />
                <b className="text-[17px] leading-[1.2] tracking-tight wrap-anywhere">
                  {course.name}
                </b>
                <small className="mt-auto">{course.instructor}</small>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function DemoLatestUpdates() {
  if (!demoLatest.length) return null;
  return (
    <details className="group mb-5 rounded-[18px] border border-rule bg-hover mobile:mb-3">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-[18px] px-4 py-3 font-semibold hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        Najnowsze
        <ChevronDown className="text-accent motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <div className="mx-4 border-t border-rule">
        {demoLatest.map(({ title, publishedAt, course, href, pdf }) => {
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

type DemoRoom = (typeof rooms)[number];

function DemoUpcomingDeadline({
  room,
  onRead,
}: {
  room: DemoRoom;
  onRead: () => void;
}) {
  const { events, today, clock } = usePortal();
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

function DemoRoomDetails({
  room,
  showAnnouncement,
}: {
  room: DemoRoom;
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
      <DemoUpcomingDeadline room={room} onRead={markRead} />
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

export function RoomList({
  selected,
  showAnnouncement,
}: {
  selected?: string;
  showAnnouncement: boolean;
}) {
  const { isLive } = usePortal();
  const router = useRouter();

  // Preserve bookmarks from the original anchor-based room list.
  useEffect(() => {
    const match = /^#room-(\d+)$/.exec(location.hash);
    if (!selected && match && rooms[Number(match[1])])
      router.replace(`/courses?room=${Number(match[1])}`);
  }, [router, selected]);

  if (isLive) {
    return (
      <LiveRoomList selected={selected} showAnnouncement={showAnnouncement} />
    );
  }

  const room = rooms.find((_, index) => String(index) === selected);
  if (room)
    return (
      <DemoRoomDetails
        key={`${room.name}-${showAnnouncement}`}
        room={room}
        showAnnouncement={showAnnouncement}
      />
    );

  return (
    <>
      <h1 className={heading}>Pokoje</h1>
      <DemoLatestUpdates />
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
