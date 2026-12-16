"use client";

import { CheckCheck } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { chip, row } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

export function PortalAlerts() {
  const {
    notifications,
    unreadTotalCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = usePortal();

  if (!notifications.length) {
    return <p className="text-dim">Brak nowych powiadomień.</p>;
  }

  return (
    <>
      {unreadTotalCount > 0 && (
        <div className="mb-2 flex justify-end">
          <button
            className={cn(chip, "px-3 py-1.5 text-xs text-accent")}
            onClick={() => {
              void markAllNotificationsRead().catch(() =>
                toast.error("Nie udało się oznaczyć powiadomień."),
              );
            }}
          >
            <CheckCheck className="size-4" />
            Oznacz wszystkie jako przeczytane
          </button>
        </div>
      )}
      {notifications.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={cn(row, item.isRead && "opacity-70")}
          onClick={() => {
            void markNotificationRead(item).catch(() => {});
          }}
        >
          {!item.isRead && (
            <span
              className="size-2 shrink-0 rounded-full bg-accent"
              aria-label="Nieprzeczytane"
            />
          )}
          <span className="min-w-0 flex-1">{item.content}</span>
        </Link>
      ))}
    </>
  );
}
