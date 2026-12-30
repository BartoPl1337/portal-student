import { useConvexAuth, useQuery } from "convex/react";
import { ChevronDown, FileText, Megaphone } from "lucide-react";
import Link from "next/link";
import { row } from "@/components/shared/portal-styles";
import { api } from "@/convex/_generated/api";

export function LatestUpdates() {
  const { isAuthenticated } = useConvexAuth();
  const latest = useQuery(
    api.courses.getLatestUpdates,
    isAuthenticated ? {} : "skip",
  );
  if (!latest?.length) return null;
  return (
    <details className="group mb-5 rounded-[18px] border border-rule bg-hover mobile:mb-3">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-[18px] px-4 py-3 font-semibold hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        Najnowsze
        <ChevronDown className="text-accent motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <div className="mx-4 border-t border-rule">
        {latest.map((item) => {
          const { _id, _creationTime, title, courseId, courseName, fileUrl } = item;
          const Icon = fileUrl ? FileText : Megaphone;
          const content = (
            <>
              <Icon />
              <span className="min-w-0 flex-1">
                <b>{title}</b>
                <small>
                  {courseName} · {fileUrl ? "PDF" : "Ogłoszenie"}
                </small>
              </span>
              <time
                className="shrink-0 text-[13px] text-dim"
                dateTime={new Date(_creationTime).toISOString()}
              >
                {new Date(_creationTime).toLocaleDateString("pl-PL", {
                  day: "numeric",
                  month: "long",
                  timeZone: "Europe/Warsaw",
                })}
              </time>
            </>
          );
          return fileUrl ? (
            <a
              key={_id}
              href={fileUrl}
              className={row}
              target="_blank"
              rel="noopener"
            >
              {content}
            </a>
          ) : (
            <Link
              key={_id}
              href={`/courses?room=${courseId}&tab=announcements`}
              className={row}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </details>
  );
}
