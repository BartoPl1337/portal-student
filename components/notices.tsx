"use client";

import { useMutation, useQuery } from "convex/react";
import { ChevronRight } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { formatShortDate } from "@/lib/date-time";
import { cn } from "@/lib/utils";
import { news } from "./portal-data";
import { row } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

export function Notices({
  limit = 20,
  showMeta = false,
}: {
  limit?: number;
  showMeta?: boolean;
}) {
  const { notice, isLive } = usePortal();
  const liveFeed = useQuery(
    api.announcements.listFeed,
    isLive ? { limit } : "skip",
  );
  const markAsRead = useMutation(api.announcements.markAsRead);

  if (isLive) {
    if (!liveFeed) {
      return <p className="py-3 text-sm text-dim">Wczytywanie ogłoszeń…</p>;
    }
    if (!liveFeed.length) {
      return <p className="py-3 text-sm text-dim">Brak ogłoszeń.</p>;
    }
    return liveFeed.map((item) => (
      <button
        key={item._id}
        className={cn(
          row,
          "min-h-[47px] justify-between text-[14px] compact:min-h-[42px] short:min-h-10",
        )}
        onClick={() => {
          if (!item.isRead) {
            void markAsRead({ announcementId: item._id }).catch(() => {});
          }
          notice({
            title: item.title,
            text: item.content,
            author: [
              item.author,
              item.courseName,
              formatShortDate(item.publishedAt),
            ]
              .filter(Boolean)
              .join(" · "),
          });
        }}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {!item.isRead && (
            <span
              className="size-1.5 shrink-0 rounded-full bg-accent"
              aria-label="Nieprzeczytane"
            />
          )}
          <span className="min-w-0 flex-1">
            <b className="font-[560]">{item.title}</b>
            {showMeta && (
              <small>
                {[
                  item.author,
                  item.courseName,
                  formatShortDate(item.publishedAt),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            )}
          </span>
        </span>
        <ChevronRight />
      </button>
    ));
  }

  return news.slice(0, limit).map((item, index) => (
    <button
      id={`news-${index}`}
      key={item.id}
      className={cn(
        row,
        "min-h-[47px] justify-between text-[14px] compact:min-h-[42px] short:min-h-10",
      )}
      onClick={() => notice(item)}
    >
      <span className="min-w-0 flex-1">
        <b className="font-[560]">{item.title}</b>
        {showMeta && <small>{item.author}</small>}
      </span>
      <ChevronRight />
    </button>
  ));
}
