"use client";

import { portal, panel, field, row, sectionHeader } from "./portal-styles";
import { cn } from "@/lib/utils";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { AppSidebar, MoreMenu } from "./app-sidebar";
import { DashboardHeader } from "./dashboard-header";
import {
  dateLabel,
  navigation,
  news,
  rooms,
  today,
  unreadMessages,
} from "./portal-data";
import { PreferencesPanel, usePreferences } from "./portal-preferences";

import { useCalendarEvents } from "./use-calendar-events";

type Modal = { title: string; body?: ReactNode };
function usePortalState() {
  const [done, setDone] = useState<string[]>([]);
  const [readNotices, setReadNotices] = useState<string[]>([]);
  const [day, setDay] = useState(today);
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
    day,
    setDay,
    modal,
    open,
    customize,
    notice,
    sessionPending,
    user: session?.user,
  };
}
const Portal = createContext<ReturnType<typeof usePortalState> | null>(null);
export function usePortal() {
  const state = useContext(Portal);
  if (!state) throw new Error("Missing portal layout");
  return state;
}

function SearchResults() {
  const { events, setDay } = usePortal();
  const [query, setQuery] = useState("");
  const items: { label: string; href: string; day?: string }[] = [
    ...navigation,
    ...rooms.flatMap((room, index) =>
      [room.name, ...room.files.map((file) => file.name)].map((label) => ({
        label,
        href: `/courses?room=${index}`,
      })),
    ),
    ...news.map(({ title: label }, index) => ({
      label,
      href: `/announcements#news-${index}`,
    })),
    ...events.map((entry) => ({
      label: `${entry.name} · ${dateLabel(entry.day)}, ${entry.start}`,
      href: "/calendar",
      day: entry.day,
    })),
  ];
  const term = query.trim().toLowerCase();
  const matches = items.filter((item) =>
    item.label.toLowerCase().includes(term),
  );
  return (
    <>
      <input
        className={field}
        autoFocus
        aria-label="Szukaj"
        placeholder="Przedmiot, plik, wydarzenie…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.map((item, index) => (
        <Link
          className={row}
          key={index}
          href={item.href}
          onClick={() => {
            if (item.day !== undefined) setDay(item.day);
          }}
        >
          {item.label}
        </Link>
      ))}
      {!matches.length && <p>Brak wyników.</p>}
    </>
  );
}

function Dialog({
  modal,
  close,
  children,
}: {
  modal: Modal;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="caption"
      className={cn(
        "fixed inset-0 z-5 m-auto overflow-auto rounded-[23px] border border-edge bg-solid/94 text-ink shadow-[0_28px_90px_#0005,inset_0_1px_2px_#ffffff42] backdrop-filter-(--glass) [scrollbar-width:thin] motion-safe:open:animate-portal motion-safe:open:[animation-duration:180ms] [&_p]:mt-3.5 [&_p]:mb-[18px] [&_p]:wrap-anywhere [&_p]:whitespace-pre-line",
        modal.body
          ? "max-h-[90%] w-[min(450px,94%)] p-6 backdrop:bg-[#01071942] backdrop:backdrop-blur-[4px]"
          : "mr-[3%] max-h-[95%] w-[min(392px,94%)] p-[22px] backdrop:bg-[#0000000a] mobile:m-auto mobile:max-h-[94%] mobile:p-[17px]",
      )}
      onCancel={close}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) close();
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          close();
      }}
    >
      <div className={cn(sectionHeader, modal.body ? "mb-[18px]" : "mb-1.5")}>
        <h2 className="min-w-0 wrap-anywhere" id="caption">
          {modal.title}
        </h2>
        <button
          className="rounded-full p-[7px] text-[13px] text-accent [&_svg]:size-4"
          aria-label="Zamknij"
          onClick={close}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export default function SidebarWrapper({ children }: { children: ReactNode }) {
  const path = usePathname();
  const state = usePortalState();
  const { open, modal, customize, notice, user } = state;
  const preferences = usePreferences();
  const { prefs, style, change } = preferences;
  const toggle = () => change({ wide: !prefs.wide });
  const close = () => open(null);
  const search = () =>
    open({
      title: "Szukaj w portalu",
      body: <SearchResults />,
    });
  const alerts = () =>
    open({
      title: "Powiadomienia",
      body: (
        <>
          <Link className={row} href="/messages">
            Nieprzeczytane wiadomości: {unreadMessages}
          </Link>
          <Link href="/courses?room=0" className={row}>
            Algorytmy · 2 nowe pliki
          </Link>
          <button className={row} onClick={() => notice(news[0])}>
            {news[0].title}
          </button>
        </>
      ),
    });
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        modal ||
        !(event.ctrlKey || event.metaKey) ||
        (event.target as Element).matches("input,select,textarea")
      )
        return;
      if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        search();
      }
      if (event.key.toLowerCase() === "b" && window.innerWidth >= 850) {
        event.preventDefault();
        toggle();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  return (
    <Portal.Provider value={state}>
      <div
        id="studio"
        lang="pl"
        className={cn(portal, "h-dvh")}
        data-wide={prefs.wide}
        style={style}
        data-light={prefs.light}
        data-wall={prefs.wall}
      >
        <div className="mx-auto flex size-full max-w-[1520px] items-center gap-6 p-[clamp(22px,3.8vw,66px)] compact:gap-4 compact:p-5 short:py-3.5 mobile:flex-col mobile:gap-2.5 mobile:p-2.5 mobile:pb-[max(10px,env(safe-area-inset-bottom))]">
          <AppSidebar
            wide={prefs.wide}
            toggle={toggle}
            name={user?.name || "Jan Kowalski"}
            more={() =>
              open({
                title: "Więcej",
                body: <MoreMenu customize={customize} />,
              })
            }
          />
          <main
            className={cn(
              panel,
              "h-full flex-1 [scrollbar-color:var(--rule)_transparent] [scrollbar-gutter:stable] mobile:w-full",
            )}
            key={path}
          >
            <div
              className={cn(
                "mx-auto max-w-[1210px] px-[clamp(26px,3.4vw,60px)] pb-[26px] motion-safe:animate-portal compact:px-7 compact:pb-[15px] short:pb-[15px] mobile:px-[17px] mobile:pb-[18px]",
                path === "/calendar" &&
                  "min-[850px]:flex min-[850px]:h-full min-[850px]:flex-col min-[850px]:pb-4 min-[850px]:[&>header]:mb-3 min-[850px]:[&>header]:h-14 min-[850px]:[&>header]:shrink-0",
              )}
            >
              <DashboardHeader
                label={
                  navigation.find((item) => item.href === path)?.label ?? ""
                }
                search={search}
                alerts={alerts}
                light={prefs.light}
                toggleTheme={() => change({ light: !prefs.light })}
                customize={customize}
              />
              {children}
            </div>
          </main>
        </div>
        {modal && (
          <Dialog key={modal.title} modal={modal} close={close}>
            {modal.body ?? <PreferencesPanel {...preferences} close={close} />}
          </Dialog>
        )}
      </div>
    </Portal.Provider>
  );
}
