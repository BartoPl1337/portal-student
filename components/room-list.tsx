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
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { rooms } from "./portal-data";
import { heading, row } from "./portal-styles";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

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
  const courses = useQuery(api.courses.getCourses);
  // Preserve bookmarks from the original anchor-based room list.
  useEffect(() => {
    const match = /^#room-(\d+)$/.exec(location.hash);
    if (!selected && match && rooms[Number(match[1])])
      router.replace(`/courses?room=${Number(match[1])}`);
  }, [router, selected]);

  if (courses === undefined) {
    return <p>Ładowanie kursów...</p>;
  }

  if (selected !== undefined) {
    // Older dashboard links use the index in the original room list.
    const legacyRoom = /^\d+$/.test(selected) ? rooms[Number(selected)] : undefined;
    const course =
      courses.find((item) => item._id === selected) ??
      courses.find((item) => item.name === legacyRoom?.name);

    if (!course) {
      return (
        <>
          <BackToRooms />
          <p>Nie znaleziono kursu lub nie masz do niego dostępu.</p>
        </>
      );
    }

    return (
      <RoomDetails
        key={`${course._id}-${showAnnouncement}`}
        course={course}
        showAnnouncement={showAnnouncement}
      />
    );
  }

  if (courses.length === 0) {
    return <p>Nie masz jeszcze żadnych kursów.</p>;
  }

  return (
    <>
      <h1 className={heading}>Pokoje</h1>
      <LatestUpdates />
      <div className="@container">
        <div className="grid grid-cols-1 gap-3.5 mobile:gap-2.5 @min-[420px]:grid-cols-2 @min-[640px]:grid-cols-3 @min-[840px]:has-[>:nth-child(4)]:grid-cols-4">
          {courses.map((course) => (
            <Link
              key={course._id}
              href={`/courses?room=${course._id}`}
              className={cn(
                card,
                "min-h-[138px] flex-col items-start gap-2 rounded-[22px] p-[15px] hover:bg-active mobile:min-h-[112px] mobile:gap-2 mobile:p-3.5 mobile:[&>svg]:size-6",
              )}
            >
              <GraduationCap /> {/* TODO poprawic */}
              <b className="text-[17px] leading-[1.2] tracking-tight wrap-anywhere">
                {course.name}
              </b>
              <small className="mt-auto">{course.teacherName}</small>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

function BackToRooms() {
  return (
    <Link
      href="/courses"
      className="mb-3 w-fit rounded-lg py-1 text-[13px] text-dim hover:text-ink [&_svg]:size-4"
    >
      <ArrowLeft />
      Wszystkie pokoje
    </Link>
  );
}

function RoomDetails({
  course,
  showAnnouncement,
}: {
  course: { name: string; description?: string; groupId: string };
  showAnnouncement: boolean;
}) {
  return (
    <>
      <BackToRooms />
      <div className="mb-4 flex items-center gap-4 mobile:gap-2.5">
        <span className="grid size-[58px] shrink-0 place-items-center rounded-[17px] border border-rule bg-[linear-gradient(135deg,var(--active),transparent)] text-accent mobile:size-11 mobile:rounded-xl">
          <GraduationCap className="size-[30px] mobile:size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-[clamp(26px,2.6vw,36px)] wrap-anywhere mobile:text-[21px]">
            {course.name}
          </h1>
          <p className="mt-1 text-sm wrap-anywhere text-dim mobile:text-xs">
            Grupa {course.groupId}
          </p>
        </div>
      </div>
      {course.description && (
        <p className="mb-4 max-w-prose text-sm wrap-anywhere text-dim">
          {course.description}
        </p>
      )}
      <Tabs.Root defaultValue={showAnnouncement ? "Ogłoszenia" : "Materiały"}>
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
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="Materiały">
          <p className="py-3 text-dim">W tym pokoju nie ma jeszcze materiałów.</p>
        </Tabs.Content>
        <Tabs.Content value="Ogłoszenia">
          <p className="py-3 text-dim">W tym pokoju nie ma jeszcze ogłoszeń.</p>
        </Tabs.Content>
        <Tabs.Content value="Moje oceny">
          <p className="py-3 text-dim">Nie masz jeszcze ocen z tego przedmiotu.</p>
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
}
