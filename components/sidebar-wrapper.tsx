"use client";

import {
  useConvexAuth,
  useMutation,
  usePaginatedQuery,
  useQuery,
} from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { authClient } from "@/lib/auth-client";
import { endDemoSession } from "@/lib/demo-mode";
import {
  formatRelativeDue,
  localDateTimeToMs,
  msToLocalDay,
  msToLocalTime,
  useLiveClock,
} from "@/lib/date-time";
import { defaultPreferences, type Preferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { AppSidebar, MoreMenu } from "./app-sidebar";
import { DashboardHeader } from "./dashboard-header";
import { PortalAlerts } from "./portal-alerts";
import { PortalModal, type PortalModalState } from "./portal-modal";
import {
  addDays,
  initialDemoNotifications,
  navigation,
  rooms,
  tasks as demoTaskSeed,
  type Entry,
} from "./portal-data";
import { PreferencesPanel, usePreferences } from "./portal-preferences";
import { PortalSearch } from "./portal-search";
import { chip, panel, portal, primaryButton } from "./portal-styles";
import { useDemoCalendarEvents } from "./use-calendar-events";

export type PortalTask = {
  id: string;
  convexId?: Id<"userTasks">;
  title: string;
  courseLabel: string;
  dueLabel: string;
  isCompleted: boolean;
  isUrgent: boolean;
};

export type PortalCourseShortcut = {
  id: string;
  shortName: string;
  iconKey: string;
  href: string;
};

export type PortalProfile = {
  userId: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  faculty: string;
  group: string | null;
  studyYear: number | null;
  hasProfile: boolean;
};

export type PortalNotification = {
  id: string;
  convexId?: Id<"notifications">;
  type: string;
  content: string;
  href: string;
  isRead: boolean;
};

export type PortalAuthState =
  | "loading"
  | "unauthenticated"
  | "sync_error"
  | "missing_profile"
  | "demo"
  | "ready";

type DemoTask = {
  id: string;
  title: string;
  courseLabel: string;
  dueDay?: string;
  offsetDays?: number;
  isCompleted: boolean;
  isUrgent: boolean;
};

const initialDemoTasks: DemoTask[] = demoTaskSeed.map((task) => ({
  id: task.id,
  title: task.name,
  courseLabel: task.course,
  offsetDays: task.offsetDays,
  isCompleted: false,
  isUrgent: task.urgent,
}));

const demoProfile: PortalProfile = {
  userId: "demo",
  name: "Konto demo",
  email: "",
  role: "student",
  faculty: "Wersja demonstracyjna",
  group: null,
  studyYear: null,
  hasProfile: true,
};

// Wpisy demo nie mają identyfikatorów Convex: własne mają id, plan ma sourceId.
function sameEntry(a: Entry, b: Entry) {
  if (a === b) return true;
  if (a.id || b.id) return a.id === b.id;
  return (
    a.sourceId !== undefined &&
    a.sourceId === b.sourceId &&
    a.day === b.day &&
    a.start === b.start
  );
}

const roleLabels = {
  student: "Student",
  teacher: "Prowadzący",
  admin: "Administrator",
} as const;

function usePortalState(demoAllowed: boolean) {
  const { today, clock } = useLiveClock();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { isAuthenticated: convexAuthenticated, isLoading: convexAuthLoading } =
    useConvexAuth();

  const convexReady = Boolean(session?.user) && convexAuthenticated;

  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const day = selectedDay ?? today;
  const setDay = useCallback((next: string) => setSelectedDay(next), []);

  const [modal, open] = useState<PortalModalState | null>(null);
  const [readNotices, setReadNotices] = useState<string[]>([]);

  const profileQuery = useQuery(api.profiles.me, convexReady ? {} : "skip");

  const authState: PortalAuthState = useMemo(() => {
    // Serwer dopuszcza demo tylko bez zweryfikowanej sesji i po jawnym wyborze.
    if (demoAllowed && !session?.user) return "demo";
    if (sessionPending) return "loading";
    if (!session?.user) return "unauthenticated";
    if (convexAuthLoading) return "loading";
    if (!convexAuthenticated) return "sync_error";
    if (profileQuery === undefined) return "loading";
    if (profileQuery === null) return "sync_error";
    if (!profileQuery.hasProfile || !profileQuery.role) {
      return "missing_profile";
    }
    return "ready";
  }, [
    demoAllowed,
    sessionPending,
    session?.user,
    convexAuthLoading,
    convexAuthenticated,
    profileQuery,
  ]);

  const isLive = authState === "ready";
  const isDemo = authState === "demo";

  const { events: demoEvents, setEvents: setDemoEvents } =
    useDemoCalendarEvents(today);
  const [demoTasks, setDemoTasks] = useState<DemoTask[]>(initialDemoTasks);
  const [demoNotifications, setDemoNotifications] = useState(
    initialDemoNotifications,
  );

  const calendarRangeWindow = useMemo(() => {
    const fromDay = addDays(day, -45);
    const toDay = addDays(day, 60);
    return {
      fromMs: localDateTimeToMs(fromDay, "00:00"),
      toMs: localDateTimeToMs(toDay, "23:59"),
    };
  }, [day]);

  const liveEventsQuery = useQuery(
    api.calendar.listRange,
    isLive ? calendarRangeWindow : "skip",
  );
  const {
    results: liveTasksResults,
    status: tasksStatus,
    loadMore: loadMoreTasksPage,
  } = usePaginatedQuery(api.tasks.listMine, isLive ? {} : "skip", {
    initialNumItems: 50,
  });
  const liveCoursesQuery = useQuery(
    api.courses.listMyCourses,
    isLive ? {} : "skip",
  );
  const liveNotificationsQuery = useQuery(
    api.notifications.listMine,
    isLive ? { limit: 25 } : "skip",
  );
  const liveUnreadQuery = useQuery(
    api.notifications.unreadCount,
    isLive ? {} : "skip",
  );

  // Live Convex mutations
  const createPersonalEventMutation = useMutation(
    api.calendar.createPersonalEvent,
  );
  const updateEventMutation = useMutation(api.calendar.updateEvent);
  const deleteEventMutation = useMutation(api.calendar.deleteEvent);
  const linkEventsMutation = useMutation(api.calendar.linkEvents);

  const createTaskMutation = useMutation(api.tasks.create);
  const toggleTaskMutation = useMutation(api.tasks.toggleCompleted);
  const removeTaskMutation = useMutation(api.tasks.remove);

  const markNotificationReadMutation = useMutation(api.notifications.markRead);
  const markAllNotificationsReadMutation = useMutation(
    api.notifications.markAllRead,
  );

  const events: Entry[] = useMemo(() => {
    if (isDemo) return demoEvents;
    if (!liveEventsQuery) return [];
    return liveEventsQuery.map((ev) => ({
      convexId: ev._id,
      id: ev.isPersonal ? ev._id : undefined,
      sourceId: ev._id,
      day: msToLocalDay(ev.startDate),
      start: msToLocalTime(ev.startDate),
      end: msToLocalTime(ev.endDate),
      name: ev.title,
      detail: [ev.courseShortName, ev.location, ev.description]
        .filter(Boolean)
        .slice(0, 2)
        .join(" · "),
      courseId: ev.courseId ?? undefined,
      courseTone: ev.courseTone ?? undefined,
      isPersonal: ev.isPersonal,
      canEdit: ev.canEdit,
      eventType: ev.type,
      links: ev.linkedEventIds.map(String),
    }));
  }, [isDemo, demoEvents, liveEventsQuery]);

  const portalTasks: PortalTask[] = useMemo(() => {
    if (isDemo) {
      return demoTasks
        .map((item) => ({
          item,
          dueDay: item.dueDay ?? addDays(today, item.offsetDays ?? 0),
        }))
        .sort((a, b) => a.dueDay.localeCompare(b.dueDay))
        .map(({ item, dueDay }) => ({
          id: item.id,
          title: item.title,
          courseLabel: item.courseLabel,
          dueLabel: formatRelativeDue(
            localDateTimeToMs(dueDay, "23:59"),
            today,
          ),
          isCompleted: item.isCompleted,
          isUrgent: item.isUrgent,
        }));
    }
    return liveTasksResults.map((item) => ({
      id: item._id,
      convexId: item._id,
      title: item.title,
      courseLabel: item.courseLabel,
      dueLabel: formatRelativeDue(item.dueDate, today),
      isCompleted: item.isCompleted,
      isUrgent: item.isUrgent,
    }));
  }, [isDemo, demoTasks, today, liveTasksResults]);

  const courseShortcuts: PortalCourseShortcut[] = useMemo(() => {
    if (isDemo) {
      return rooms.slice(0, 5).map((room, index) => ({
        id: `demo-room-${index}`,
        shortName: room.short,
        iconKey: "iconKey" in room ? room.iconKey : "book",
        href: `/courses?room=${index}`,
      }));
    }
    if (!liveCoursesQuery) return [];
    return liveCoursesQuery.courses.slice(0, 5).map((course) => ({
      id: course._id,
      shortName: course.shortName,
      iconKey: course.icon,
      href: `/courses?room=${course._id}`,
    }));
  }, [isDemo, liveCoursesQuery]);

  const notifications: PortalNotification[] = useMemo(() => {
    if (isDemo) return demoNotifications;
    if (!liveNotificationsQuery) return [];
    return liveNotificationsQuery.map((item) => ({
      id: item._id,
      convexId: item._id,
      type: item.type,
      content: item.content,
      href: item.href,
      isRead: item.isRead,
    }));
  }, [isDemo, demoNotifications, liveNotificationsQuery]);

  const unreadMessageCount = isDemo
    ? demoNotifications.filter(
        (item) => !item.isRead && item.type === "new_message",
      ).length
    : (liveUnreadQuery?.messages ?? 0);
  const unreadTotalCount = isDemo
    ? demoNotifications.filter((item) => !item.isRead).length
    : (liveUnreadQuery?.total ?? 0);

  function assertLiveSession() {
    if (!isLive) {
      throw new Error("Brak aktywnej zsynchronizowanej sesji.");
    }
  }

  async function createEvent(input: {
    name: string;
    day: string;
    start: string;
    end: string;
    detail?: string;
  }) {
    if (isDemo) {
      setDemoEvents((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          day: input.day,
          start: input.start,
          end: input.end,
          name: input.name.trim(),
          detail: input.detail?.trim() || "Własne wydarzenie",
          isPersonal: true,
          canEdit: true,
        },
      ]);
      return;
    }
    assertLiveSession();
    await createPersonalEventMutation({
      title: input.name.trim(),
      description: input.detail?.trim() || "Własne wydarzenie",
      startDate: localDateTimeToMs(input.day, input.start),
      endDate: localDateTimeToMs(input.day, input.end),
      type: "other",
    });
  }

  async function updateEvent(
    entry: Entry,
    patch: { name?: string; day: string; start: string; end: string },
  ) {
    if (isDemo) {
      setDemoEvents((previous) =>
        previous.map((item) =>
          sameEntry(item, entry)
            ? {
                ...item,
                name: patch.name?.trim() || item.name,
                day: patch.day,
                start: patch.start,
                end: patch.end,
              }
            : item,
        ),
      );
      return;
    }
    assertLiveSession();
    if (!entry.convexId) return;
    if (entry.canEdit === false) {
      toast.error("Nie masz uprawnień do edycji tego wydarzenia.");
      return;
    }
    await updateEventMutation({
      eventId: entry.convexId as Id<"calendarEvents">,
      title: patch.name?.trim() || entry.name,
      startDate: localDateTimeToMs(patch.day, patch.start),
      endDate: localDateTimeToMs(patch.day, patch.end),
    });
  }

  async function removeEvent(entry: Entry) {
    if (isDemo) {
      setDemoEvents((previous) =>
        previous.filter((item) => !sameEntry(item, entry)),
      );
      return;
    }
    assertLiveSession();
    if (!entry.convexId) return;
    if (entry.canEdit === false) {
      toast.error("Nie możesz usunąć wydarzenia prowadzącego.");
      return;
    }
    await deleteEventMutation({
      eventId: entry.convexId as Id<"calendarEvents">,
    });
  }

  async function updateEventLinks(entry: Entry, links: string[]) {
    if (isDemo) {
      setDemoEvents((previous) =>
        previous.map((item) =>
          sameEntry(item, entry) ? { ...item, links } : item,
        ),
      );
      return;
    }
    assertLiveSession();
    if (!entry.convexId) return;
    await linkEventsMutation({
      eventId: entry.convexId as Id<"calendarEvents">,
      linkedEventIds: links as Id<"calendarEvents">[],
    });
  }

  async function toggleTask(task: PortalTask) {
    if (isDemo) {
      setDemoTasks((previous) =>
        previous.map((item) =>
          item.id === task.id
            ? { ...item, isCompleted: !item.isCompleted }
            : item,
        ),
      );
      return;
    }
    assertLiveSession();
    if (!task.convexId) return;
    await toggleTaskMutation({ taskId: task.convexId });
  }

  async function createTask(input: {
    title: string;
    courseLabel?: string;
    dueDay: string;
    isUrgent?: boolean;
  }) {
    if (isDemo) {
      setDemoTasks((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          title: input.title.trim(),
          courseLabel: input.courseLabel?.trim() || "Osobiste",
          dueDay: input.dueDay,
          isCompleted: false,
          isUrgent: Boolean(input.isUrgent),
        },
      ]);
      return;
    }
    assertLiveSession();
    const dueMs = localDateTimeToMs(input.dueDay, "23:59");
    await createTaskMutation({
      title: input.title.trim(),
      courseLabel: input.courseLabel?.trim() || undefined,
      dueDate: dueMs,
      isUrgent: Boolean(input.isUrgent),
    });
  }

  async function removeTask(task: PortalTask) {
    if (isDemo) {
      setDemoTasks((previous) =>
        previous.filter((item) => item.id !== task.id),
      );
      return;
    }
    assertLiveSession();
    if (!task.convexId) return;
    await removeTaskMutation({ taskId: task.convexId });
  }

  async function markNotificationRead(item: PortalNotification) {
    if (isDemo) {
      setDemoNotifications((previous) =>
        previous.map((notice) =>
          notice.id === item.id ? { ...notice, isRead: true } : notice,
        ),
      );
      return;
    }
    assertLiveSession();
    if (item.isRead) return;
    if (!item.convexId) return;
    await markNotificationReadMutation({ notificationId: item.convexId });
  }

  async function markAllNotificationsRead() {
    if (isDemo) {
      setDemoNotifications((previous) =>
        previous.map((notice) => ({ ...notice, isRead: true })),
      );
      return;
    }
    assertLiveSession();
    await markAllNotificationsReadMutation({});
  }

  const customize = useCallback(
    () => open({ title: "Wygląd i nawigacja" }),
    [],
  );
  const notice = useCallback(
    ({
      title,
      text,
      author,
    }: {
      title: string;
      text: string;
      author: string;
    }) =>
      open({
        title,
        body: (
          <>
            <small>{author}</small>
            <p>{text}</p>
          </>
        ),
      }),
    [],
  );

  const profile: PortalProfile | null = isDemo
    ? demoProfile
    : profileQuery && profileQuery.hasProfile && profileQuery.role
      ? {
          userId: profileQuery.userId,
          name: profileQuery.name,
          email: profileQuery.email,
          role: profileQuery.role,
          faculty: profileQuery.faculty ?? "",
          group: profileQuery.group,
          studyYear: profileQuery.studyYear,
          hasProfile: true,
        }
      : null;

  return {
    today,
    clock,
    authState,
    isLive,
    isDemo,
    profile,
    events,
    createEvent,
    updateEvent,
    removeEvent,
    updateEventLinks,
    tasks: portalTasks,
    canLoadMoreTasks: tasksStatus === "CanLoadMore",
    loadMoreTasks: () => loadMoreTasksPage(50),
    toggleTask,
    createTask,
    removeTask,
    courseShortcuts,
    notifications,
    unreadMessageCount,
    unreadTotalCount,
    markNotificationRead,
    markAllNotificationsRead,
    readNotices,
    setReadNotices,
    day,
    setDay,
    modal,
    open,
    customize,
    notice,
    sessionPending: authState === "loading",
    user: session?.user,
  };
}

const Portal = createContext<ReturnType<typeof usePortalState> | null>(null);
export function usePortal() {
  const state = useContext(Portal);
  if (!state) throw new Error("Missing portal layout");
  return state;
}

export default function SidebarWrapper({
  children,
  initialPreferences = defaultPreferences,
  demo = false,
}: {
  children: ReactNode;
  initialPreferences?: Preferences;
  demo?: boolean;
}) {
  const path = usePathname();
  const router = useRouter();
  const state = usePortalState(demo);
  const { open, modal, customize, user, profile, authState } = state;
  const preferences = usePreferences(initialPreferences);
  const { prefs, style, change } = preferences;
  const [studioEl, setStudioEl] = useState<HTMLDivElement | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const toggle = useCallback(
    () => change({ wide: !prefs.wide }),
    [change, prefs.wide],
  );
  const close = useCallback(() => open(null), [open]);
  const search = useCallback(
    () =>
      open({
        title: "Szukaj w portalu",
        body: <PortalSearch />,
      }),
    [open],
  );
  const alerts = useCallback(
    () =>
      open({
        title: "Powiadomienia",
        body: <PortalAlerts />,
      }),
    [open],
  );

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        modal ||
        !(event.ctrlKey || event.metaKey) ||
        (event.target instanceof Element &&
          event.target.matches("input,select,textarea"))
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
  }, [modal, search, toggle]);

  useEffect(() => {
    if (authState === "unauthenticated") {
      window.location.replace("/login");
    }
  }, [authState]);

  async function handleEmergencySignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      window.location.replace("/login");
    }
  }

  if (!(authState === "ready" || authState === "demo") || !profile) {
    return (
      <main
        id="studio"
        className={cn(portal, "grid min-h-dvh place-items-center px-4")}
        style={style}
        data-light={prefs.light}
        data-wall={prefs.wall}
      >
        <section
          className={cn(panel, "max-w-md p-6 text-center")}
          role="status"
        >
          {authState === "loading" || authState === "unauthenticated" ? (
            "Sprawdzanie sesji…"
          ) : authState === "missing_profile" ? (
            <>
              <h1 className="text-lg font-semibold">Brak profilu konta</h1>
              <p className="mt-2 text-sm text-dim">
                Twoje konto nie ma jeszcze skonfigurowanego profilu w portalu.
                Skontaktuj się z administratorem uczelni.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <button
                  className={primaryButton}
                  disabled={signingOut}
                  onClick={() => void handleEmergencySignOut()}
                >
                  {signingOut ? "Wylogowywanie…" : "Wyloguj się"}
                </button>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-lg font-semibold">
                Błąd synchronizacji sesji
              </h1>
              <p className="mt-2 text-sm text-dim">
                Nie udało się potwierdzić połączenia z bazą danych portalu.
                Zmiany nie będą zapisywane do czasu odzyskania sesji.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  className={primaryButton}
                  onClick={() => window.location.reload()}
                >
                  Spróbuj ponownie
                </button>
                <button
                  className={chip}
                  disabled={signingOut}
                  onClick={() => void handleEmergencySignOut()}
                >
                  {signingOut ? "Wylogowywanie…" : "Wyloguj się"}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    );
  }

  const displayName = profile.name || user?.name || "Użytkownik";
  const subtitle =
    [profile.faculty.replace(/^Wydział\s+/, ""), profile.group]
      .filter(Boolean)
      .join(" · ") || roleLabels[profile.role];

  const isCalendar = path === "/calendar";

  return (
    <Portal.Provider value={state}>
      <div
        id="studio"
        ref={setStudioEl}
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
            name={displayName}
            subtitle={subtitle}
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
          >
            <div
              className={cn(
                "mx-auto max-w-[1210px] px-[clamp(26px,3.4vw,60px)] pb-[26px] compact:px-7 compact:pb-[15px] short:pb-[15px] mobile:px-[17px] mobile:pb-[18px]",
                isCalendar &&
                  "min-[850px]:flex min-[850px]:h-full min-[850px]:flex-col min-[850px]:pb-4 min-[850px]:[&>header]:mb-3 min-[850px]:[&>header]:h-14 min-[850px]:[&>header]:shrink-0",
              )}
            >
              <DashboardHeader
                label={
                  navigation.find((item) => item.href === path)?.label ?? ""
                }
                search={search}
                alerts={alerts}
                alertCount={state.unreadTotalCount}
                light={prefs.light}
                toggleTheme={() => change({ light: !prefs.light })}
                customize={customize}
              />
              {authState === "demo" && (
                <div
                  role="note"
                  className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] border border-edge bg-active px-4 py-2.5 text-[13px]"
                >
                  <span>
                    <b className="font-[650] text-accent">Tryb demo.</b> Dane
                    przykładowe, zmiany zostają tylko w tej przeglądarce.
                  </span>
                  <button
                    className={cn(chip, "px-3 py-1.5 text-xs")}
                    onClick={() => {
                      endDemoSession();
                      router.replace("/login");
                      router.refresh();
                    }}
                  >
                    Zaloguj się
                  </button>
                </div>
              )}
              <div
                key={path}
                className={cn(
                  "motion-safe:animate-portal",
                  isCalendar &&
                    "min-[850px]:flex min-[850px]:min-h-0 min-[850px]:flex-1 min-[850px]:flex-col",
                )}
              >
                {children}
              </div>
            </div>
          </main>
        </div>
        <PortalModal modal={modal} close={close} container={studioEl}>
          {modal?.body ?? <PreferencesPanel {...preferences} close={close} />}
        </PortalModal>
      </div>
    </Portal.Provider>
  );
}
