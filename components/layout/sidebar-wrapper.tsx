"use client";
import { Button } from "@/components/ui/button";
import { portal, panel, row } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MoreMenu } from "./more-menu";
import { AppSidebar } from "./app-sidebar";
import { DashboardHeader } from "./dashboard-header";
import {
  navigation,
  news,
  unreadMessages,
} from "@/components/data/portal-data";
import { PreferencesPanel } from "@/components/settings/preferences-panel";
import { usePreferences } from "@/components/settings/use-preferences";
import { Portal, usePortalState } from "./portal-context";
import { Dialog } from "./dialog";
import { SearchResults } from "./search-results";
import { LatestRoomNotice } from "./latest-room-notice";

export default function SidebarWrapper({
  children,
  initialTime,
}: {
  children: ReactNode;
  initialTime: number;
}) {
  const path = usePathname();
  const state = usePortalState(initialTime);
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
          <LatestRoomNotice />
          <Button variant="row" onClick={() => notice(news[0])}>
            {news[0].title}
          </Button>
        </>
      ),
    });
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        modal ||
        document.querySelector("dialog[open]") ||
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
  if (state.sessionFailed) {
    return (
      <div
        id="studio"
        className={cn(portal, "grid h-dvh place-items-center p-5")}
        style={style}
        data-light={prefs.light}
        data-wall={prefs.wall}
      >
        <main role="alert" className={cn(panel, "max-w-md p-6")}>
          <h1 className="text-xl">Nie udało się potwierdzić sesji</h1>
          <p className="my-4 text-dim">
            Sprawdź połączenie i spróbuj ponownie.
          </p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Spróbuj ponownie
          </Button>
        </main>
      </div>
    );
  }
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
            name={user?.name ?? ""}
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
          <Dialog
            key={modal.title}
            title={modal.title}
            preferences={!modal.body}
            close={close}
          >
            {modal.body ?? <PreferencesPanel {...preferences} close={close} />}
          </Dialog>
        )}
      </div>
    </Portal.Provider>
  );
}
