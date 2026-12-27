import { createContext, useContext, useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { usePortalTime } from "./use-portal-time";
import { news } from "@/components/data/portal-data";
import { useCalendarEvents } from "@/components/calendar/use-calendar-events";

export type Modal = { title: string; body?: ReactNode };
export function usePortalState(initialTime: number) {
  const time = usePortalTime(initialTime);
  const [done, setDone] = useState<string[]>([]);
  const [readNotices, setReadNotices] = useState<string[]>([]);
  const [selectedDay, setDay] = useState<string>();
  const [modal, open] = useState<Modal | null>(null);
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { events, setEvents } = useCalendarEvents(session?.user.id);
  const customize = () => open({ title: "Wygląd i nawigacja" });
  const notice = ({ title, text, author }: (typeof news)[number]) =>
    open({
      title,
      body: (
        <>
          <small>{author}</small>
          <p>{text}</p>
        </>
      ),
    });
  return {
    events,
    setEvents,
    done,
    setDone,
    readNotices,
    setReadNotices,
    ...time,
    day: selectedDay ?? time.today,
    setDay,
    modal,
    open,
    customize,
    notice,
    sessionPending,
    user: session?.user,
  };
}
export const Portal = createContext<ReturnType<typeof usePortalState> | null>(
  null,
);
export function usePortal() {
  const state = useContext(Portal);
  if (!state) throw new Error("Missing portal layout");
  return state;
}
