import { createContext, useContext, useState, type ReactNode } from "react";
import { useConvexAuth } from "convex/react";
import { redirect } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { usePortalTime } from "./use-portal-time";
import { news } from "@/components/data/portal-data";

export type Modal = { title: string; body?: ReactNode };
export function usePortalState(initialTime: number) {
  const time = usePortalTime(initialTime);
  const [done, setDone] = useState<string[]>([]);
  const [readNotices, setReadNotices] = useState<string[]>([]);
  const [selectedDay, setDay] = useState<string>();
  const [modal, open] = useState<Modal | null>(null);
  const {
    data: session,
    isPending: sessionPending,
    error,
  } = authClient.useSession();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [view, setView] = useState("Tydzień");

  const day = selectedDay ?? time.today;

  // The server layout stays mounted when another tab ends the session.
  if (!sessionPending && !session && (!error || error.status === 401)) {
    redirect("/login");
  }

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
    view,
    setView,
    done,
    setDone,
    readNotices,
    setReadNotices,
    ...time,
    day,
    setDay,
    modal,
    open,
    customize,
    notice,
    sessionPending,
    sessionFailed: !sessionPending && !isLoading && !isAuthenticated,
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
