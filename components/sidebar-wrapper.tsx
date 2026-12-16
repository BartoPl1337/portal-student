"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { authClient } from "@/lib/auth-client";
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
import { addDays, navigation, type Entry } from "./portal-data";
import { PreferencesPanel, usePreferences } from "./portal-preferences";
import { PortalSearch } from "./portal-search";
import { panel, portal } from "./portal-styles";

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
  group: string;
  studyYear: number;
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

function usePortalState() {
  const { today, clock } = useLiveClock();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { isAuthenticated: convexAuthenticated, isLoading: convexAuthLoading } =
    useConvexAuth();

  const isLive = Boolean(session?.user) && convexAuthenticated;
  const isDemo = !sessionPending && !convexAuthLoading && !session?.user;

  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const day = selectedDay ?? today;
  const setDay = useCallback((next: string) => setSelectedDay(next), []);

  const [modal, open] = useState<PortalModalState | null>(null);
  const [readNotices, setReadNotices] = useState<string[]>([]);

  const profileQuery = useQuery(api.profiles.me, isLive ? {} : "skip");
  const ensureProfileMutation = useMutation(api.profiles.ensureProfile);
  const ensuredRef = useRef(false);

  useEffect(() => {
    if (
      isLive &&
      profileQuery &&
      !profileQuery.hasProfile &&
      !ensuredRef.current
    ) {
      ensuredRef.current = true;
      void ensureProfileMutation({}).catch(() => {
        ensuredRef.current = false;
      });
    }
  }, [isLive, profileQuery, ensureProfileMutation]);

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
  const liveTasksQuery = useQuery(api.tasks.listMine, isLive ? {} : "skip");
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
  }, [liveEventsQuery]);

  const portalTasks: PortalTask[] = useMemo(() => {
    if (!liveTasksQuery) return [];
    return liveTasksQuery.map((item) => ({
      id: item._id,
      convexId: item._id,
      title: item.title,
      courseLabel: item.courseLabel,
      dueLabel: formatRelativeDue(item.dueDate, today),
      isCompleted: item.isCompleted,
      isUrgent: item.isUrgent,
    }));
  }, [today, liveTasksQuery]);

  const courseShortcuts: PortalCourseShortcut[] = useMemo(() => {
    if (!liveCoursesQuery) return [];
    return liveCoursesQuery.courses.slice(0, 5).map((course) => ({
      id: course._id,
      shortName: course.shortName,
      iconKey: course.icon,
      href: `/courses?room=${course._id}`,
    }));
  }, [liveCoursesQuery]);

  const notifications: PortalNotification[] = useMemo(() => {
    if (!liveNotificationsQuery) return [];
    return liveNotificationsQuery.map((item) => ({
      id: item._id,
      convexId: item._id,
      type: item.type,
      content: item.content,
      href: item.href,
      isRead: item.isRead,
    }));
  }, [liveNotificationsQuery]);

  const unreadMessageCount = liveUnreadQuery?.messages ?? 0;
  const unreadTotalCount = liveUnreadQuery?.total ?? 0;

  async function createEvent(input: {
    name: string;
    day: string;
    start: string;
    end: string;
    detail?: string;
  }) {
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
    if (!entry.convexId) return;
    await linkEventsMutation({
      eventId: entry.convexId as Id<"calendarEvents">,
      linkedEventIds: links as Id<"calendarEvents">[],
    });
  }

  async function toggleTask(task: PortalTask) {
    if (!task.convexId) return;
    await toggleTaskMutation({ taskId: task.convexId });
  }

  async function createTask(input: {
    title: string;
    courseLabel?: string;
    dueDay: string;
    isUrgent?: boolean;
  }) {
    const dueMs = localDateTimeToMs(input.dueDay, "23:59");
    await createTaskMutation({
      title: input.title.trim(),
      courseLabel: input.courseLabel?.trim() || undefined,
      dueDate: dueMs,
      isUrgent: Boolean(input.isUrgent),
    });
  }

  async function removeTask(task: PortalTask) {
    if (!task.convexId) return;
    await removeTaskMutation({ taskId: task.convexId });
  }

  async function markNotificationRead(item: PortalNotification) {
    if (item.isRead) return;
    if (!item.convexId) return;
    await markNotificationReadMutation({ notificationId: item.convexId });
  }

  async function markAllNotificationsRead() {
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

  const profile: PortalProfile | null = profileQuery
    ? {
        userId: profileQuery.userId,
        name: profileQuery.name,
        email: profileQuery.email,
        role: profileQuery.role,
        faculty: profileQuery.faculty,
        group: profileQuery.group,
        studyYear: profileQuery.studyYear,
        hasProfile: profileQuery.hasProfile,
      }
    : null;

  return {
    today,
    clock,
    isLive,
    isDemo,
    profilePending: profileQuery === undefined,
    profile,
    events,
    createEvent,
    updateEvent,
    removeEvent,
    updateEventLinks,
    tasks: portalTasks,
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
    sessionPending:
      sessionPending || (Boolean(session?.user) && convexAuthLoading),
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
}: {
  children: ReactNode;
  initialPreferences?: Preferences;
}) {
  const path = usePathname();
  const state = usePortalState();
  const { open, modal, customize, user, profile, isDemo } = state;
  const preferences = usePreferences(initialPreferences);
  const { prefs, style, change } = preferences;
  const [studioEl, setStudioEl] = useState<HTMLDivElement | null>(null);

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
    if (isDemo) window.location.replace("/login");
  }, [isDemo]);

  if (!state.isLive || !profile) {
    const pending =
      state.sessionPending || (state.isLive && state.profilePending);
    return (
      <main
        id="studio"
        className={cn(portal, "grid min-h-dvh place-items-center")}
        style={style}
        data-light={prefs.light}
        data-wall={prefs.wall}
      >
        <section className={cn(panel, "p-6 text-center")} role="status">
          {pending || isDemo ? (
            "Sprawdzanie sesji…"
          ) : (
            <>
              <p>Nie udało się potwierdzić sesji.</p>
              <button
                className="mt-4 text-accent"
                onClick={() => window.location.reload()}
              >
                Spróbuj ponownie
              </button>
            </>
          )}
        </section>
      </main>
    );
  }

  const displayName = profile.name || user?.name || "Użytkownik";
  const subtitle = [profile.faculty.replace("Wydział ", ""), profile.group]
    .filter(Boolean)
    .join(" · ");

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
