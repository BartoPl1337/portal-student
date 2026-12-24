import { ChevronDown, FileText, Megaphone } from "lucide-react";
import Link from "next/link";
import { rooms } from "@/components/data/portal-data";
import { row } from "@/components/shared/portal-styles";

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

export function LatestUpdates() {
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
