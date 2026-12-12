"use client";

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
import { navigation, news, rooms, schedule, type Entry } from "./portal-data";
import { PreferencesPanel, usePreferences } from "./portal-preferences";

type Modal = { title: string; body?: ReactNode };
function usePortalState() {
  const [events, setEvents] = useState(schedule);
  const [done, setDone] = useState<string[]>([]);
  const [day, setDay] = useState(12);
  const [modal, open] = useState<Modal | null>(null);
  const { data: session } = authClient.useSession();
  const customize = () => open({ title: "Wygląd i nawigacja" });
  const notice = ([title, text, author]: string[]) =>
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
    day,
    setDay,
    modal,
    open,
    customize,
    notice,
    user: session?.user,
  };
}
const Portal = createContext<ReturnType<typeof usePortalState> | null>(null);
export function usePortal() {
  const state = useContext(Portal);
  if (!state) throw new Error("Missing portal layout");
  return state;
}

function SearchResults({ events }: { events: Entry[] }) {
  const [query, setQuery] = useState("");
  const items: { label: string; href: string; day?: number }[] = [
    ...navigation,
    ...rooms.flatMap((room, index) =>
      [room.name, ...room.files].map((label) => ({
        label,
        href: `/courses#room-${index}`,
      })),
    ),
    ...news.map(([label], index) => ({
      label,
      href: `/announcements#news-${index}`,
    })),
    ...events.map((entry) => ({
      label: `${entry.name} · ${entry.day} maja, ${entry.start}`,
      href: "/calendar",
      day: entry.day,
    })),
  ];
  const { setDay } = usePortal();
  const matches = items.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <input
        autoFocus
        aria-label="Szukaj"
        placeholder="Przedmiot, plik, wydarzenie…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.map((item, index) => (
        <Link
          className="row"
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
      className={modal.body ? "" : "preferences"}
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
      <div className="section">
        <h2 id="caption">{modal.title}</h2>
        <button className="icon" aria-label="Zamknij" onClick={close}>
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
  const { open, modal, customize, notice, user, events } = state;
  const preferences = usePreferences();
  const { prefs, style, change } = preferences;
  const toggle = () => change({ wide: !prefs.wide });
  const close = () => open(null);
  const search = () =>
    open({
      title: "Szukaj w portalu",
      body: <SearchResults events={events} />,
    });
  const alerts = () =>
    open({
      title: "Powiadomienia",
      body: (
        <>
          <Link className="row" href="/messages">
            Nieprzeczytane wiadomości: 4
          </Link>
          <Link href="/courses#room-0" className="row">
            Algorytmy · 2 nowe pliki
          </Link>
          <button className="row" onClick={() => notice(news[0])}>
            {news[0][0]}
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
        className={prefs.wide ? "wide" : ""}
        style={style}
        data-wall={prefs.wall}
      >
        <div className="shell">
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
          <main className="work" key={path}>
            <div className="inner">
              <DashboardHeader
                label={
                  navigation.find((item) => item.href === path)?.label ?? ""
                }
                search={search}
                alerts={alerts}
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
