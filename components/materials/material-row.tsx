import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/components/data/portal-data";
import { primaryButton } from "@/components/shared/portal-styles";
import { usePortal } from "@/components/layout/portal-context";
import { type Room } from "./types";
import { FavoriteButton } from "./favorite-button";

export function MaterialRow({
  course,
  file,
  compact,
}: {
  course: Room;
  file: Room["files"][number];
  compact: boolean;
}) {
  const { open } = usePortal();
  return (
    <li className="flex items-center gap-2 border-b border-rule last:border-0">
      <button
        className={cn(
          "min-w-0 flex-1 rounded-xl px-[3px] wrap-anywhere",
          compact
            ? "min-h-[62px] py-2 mobile:min-h-[70px]"
            : "min-h-[70px] py-3",
        )}
        onClick={() =>
          open({
            title: file.name,
            body: (
              <>
                <small>{course.name}</small>
                <p>{file.description}</p>
                <div className="flex flex-wrap gap-2">
                  <a
                    className={primaryButton}
                    href={file.href}
                    target="_blank"
                    rel="noopener"
                  >
                    <FileText />
                    Otwórz PDF
                  </a>
                  <FavoriteButton file={file} full />
                </div>
              </>
            ),
          })
        }
      >
        <FileText className={compact ? "text-accent" : "text-dim"} />
        <span>
          <b className="font-[590]">{file.name}</b>
          <small className="text-[14px] mobile:text-[13px]">
            {compact
              ? file.description
              : course.short + " · " + course.instructor}
          </small>
        </span>
      </button>
      {compact && (
        <time
          className="shrink-0 text-[13px] text-dim max-[540px]:hidden"
          dateTime={file.publishedAt}
        >
          {formatDate(file.publishedAt.slice(0, 10), {
            day: "numeric",
            month: "long",
          })}
        </time>
      )}
      <FavoriteButton file={file} />
    </li>
  );
}
