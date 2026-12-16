import {
  BookOpen,
  CodeXml,
  Network,
  Terminal,
  GitBranch,
  Box,
  BrainCircuit,
  Binary,
  Languages,
  Scale,
  CalendarDays,
  Database,
  Folder,
  House,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Settings,
  Sigma,
  User,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export const unreadMessages = 2;

export const navigation = [
  { label: "Dzisiaj", href: "/", icon: House, dock: true },
  { label: "Kalendarz", href: "/calendar", icon: CalendarDays, dock: true },
  { label: "Pokoje", href: "/courses", icon: BookOpen, dock: true },
  { label: "Pliki", href: "/materials", icon: Folder },
  { label: "Forum", href: "/forum", icon: MessagesSquare },
  { label: "Ogłoszenia", href: "/announcements", icon: Megaphone },
  {
    label: "Wiadomości",
    href: "/messages",
    icon: MessageCircle,
    dock: true,
    isMessages: true,
  },
  { label: "Mój profil", href: "/profile", icon: User, secondary: true },
  { label: "Ustawienia", href: "/settings", icon: Settings, secondary: true },
];

export const courseIconMap: Record<string, LucideIcon> = {
  workflow: Workflow,
  database: Database,
  sigma: Sigma,
  code: CodeXml,
  network: Network,
  terminal: Terminal,
  git: GitBranch,
  box: Box,
  brain: BrainCircuit,
  binary: Binary,
  languages: Languages,
  scale: Scale,
  book: BookOpen,
};

export function resolveCourseIcon(name?: string | null): LucideIcon {
  if (!name) return BookOpen;
  return courseIconMap[name] ?? BookOpen;
}

export const rooms = [
  {
    name: "Algorytmy i struktury danych",
    short: "Algorytmy",
    icon: Workflow,
    iconKey: "workflow",
    tone: "#9081ed",
    instructor: "dr Anna Mazur",
    group: "Grupa 2",
    announcement: {
      eventId: "exam",
      title: "Kolokwium z algorytmów",
      publishedAt: "2026-05-12T09:30",
      text: "Przed jutrzejszym kolokwium przejrzyjcie zestaw 5. Na salę można wnieść jedną kartkę A4 z notatkami.",
    },
    grade: { title: "Zestaw 4", value: "4,5" },
    files: [
      {
        id: "merge",
        href: "/materials/merge.pdf",
        publishedAt: "2026-05-12T09:00",
        name: "Sortowanie przez scalanie.pdf",
        description: "Wykład 6",
      },
      {
        id: "complexity",
        href: "/materials/complexity.pdf",
        publishedAt: "2026-05-11T16:30",
        name: "Złożoność obliczeniowa.pdf",
        description: "Ćwiczenia · zestaw 5",
      },
      {
        id: "trees",
        href: "/materials/trees.pdf",
        publishedAt: "2026-05-05T10:00",
        name: "Drzewa binarne.pdf",
        description: "Wykład 5",
      },
      {
        id: "stacks",
        href: "/materials/stacks.pdf",
        publishedAt: "2026-05-04T10:00",
        name: "Stosy i kolejki.pdf",
        description: "Ćwiczenia · zestaw 4",
      },
    ],
  },
  {
    name: "Bazy danych",
    short: "Bazy danych",
    icon: Database,
    iconKey: "database",
    tone: "#42b9a2",
    instructor: "dr Michał Lis",
    group: "Grupa 2",
    announcement: {
      eventId: "project",
      title: "Termin oddania projektu nr 2",
      publishedAt: "2026-05-11T15:00",
      text: "Projekt nr 2 oddajemy do piątku. Do raportu dołączcie link do repozytorium.",
    },
    grade: { title: "Projekt nr 1", value: "5,0" },
    files: [
      {
        id: "project-2",
        href: "/materials/project-2.pdf",
        publishedAt: "2026-05-08T14:00",
        name: "Projekt nr 2.pdf",
        description: "Oddaj raport i link do repozytorium do 15 maja.",
      },
    ],
  },
  {
    name: "Analiza matematyczna",
    short: "Analiza mat.",
    icon: Sigma,
    iconKey: "sigma",
    tone: "#81a8f9",
    instructor: "prof. Adam Nowak",
    group: "Grupa 2",
    announcement: {
      eventId: null,
      title: "Środowe konsultacje",
      publishedAt: "2026-05-12T08:15",
      text: "Konsultacje w środę odbędą się w sali 1.38 o 12:00.",
    },
    grade: { title: "Kolokwium nr 1", value: "4,0" },
    files: [
      {
        id: "integrals",
        href: "/materials/integrals.pdf",
        publishedAt: "2026-05-07T12:00",
        name: "Całki oznaczone.pdf",
        description: "Zadania do samodzielnego rozwiązania",
      },
    ],
  },
  ...[
    {
      name: "Programowanie obiektowe",
      short: "Programowanie",
      icon: CodeXml,
      iconKey: "code",
      instructor: "dr Marta Zielińska",
      tone: "#e7a26f",
    },
    {
      name: "Sieci komputerowe",
      short: "Sieci",
      icon: Network,
      iconKey: "network",
      instructor: "mgr Piotr Wiśniewski",
      tone: "#64b9ee",
    },
    {
      name: "Systemy operacyjne",
      short: "Systemy",
      icon: Terminal,
      iconKey: "terminal",
      instructor: "dr Paweł Wójcik",
      tone: "#85bf90",
    },
    {
      name: "Inżynieria oprogramowania",
      short: "Inżynieria",
      icon: GitBranch,
      iconKey: "git",
      instructor: "dr Ewa Kamińska",
      tone: "#c58ce2",
    },
    {
      name: "Grafika komputerowa",
      short: "Grafika",
      icon: Box,
      iconKey: "box",
      instructor: "mgr Julia Kowal",
      tone: "#ea869b",
    },
    {
      name: "Sztuczna inteligencja",
      short: "AI",
      icon: BrainCircuit,
      iconKey: "brain",
      instructor: "prof. Jan Król",
      tone: "#82b0f4",
    },
    {
      name: "Matematyka dyskretna",
      short: "Matematyka",
      icon: Binary,
      iconKey: "binary",
      instructor: "dr Alicja Wróbel",
      tone: "#63c7ba",
    },
    {
      name: "Język angielski",
      short: "Angielski",
      icon: Languages,
      iconKey: "languages",
      instructor: "mgr Olga Kaczmarek",
      tone: "#daac62",
    },
    {
      name: "Etyka w IT",
      short: "Etyka",
      icon: Scale,
      iconKey: "scale",
      instructor: "dr Kamil Zając",
      tone: "#b59cde",
    },
  ].map((room) => ({
    ...room,
    group: "Grupa 2",
    announcement: null,
    grade: null,
    files: [],
  })),
];

export const tasks = [
  {
    id: "demo-task-1",
    name: "Kolokwium",
    course: "Algorytmy",
    offsetDays: 1,
    urgent: true,
  },
  {
    id: "demo-task-2",
    name: "Projekt nr 2",
    course: "Bazy danych",
    offsetDays: 3,
    urgent: false,
  },
  {
    id: "demo-task-3",
    name: "Esej",
    course: "Etyka w IT",
    offsetDays: 8,
    urgent: false,
  },
];

export const news = [
  {
    id: "demo-news-0",
    title: "Godziny pracy dziekanatu",
    text: "W najbliższy wtorek dziekanat będzie czynny wyjątkowo od 10:00 do 14:00.",
    author: "Dziekanat",
  },
  {
    id: "demo-news-1",
    title: "Zapisy na warsztaty z Git",
    text: "Spotykamy się w czwartek o 16:00 w sali 2.12. Zabierz własny laptop.",
    author: "Koło programistów",
  },
  {
    id: "demo-news-2",
    title: "Game Jam w auli A",
    text: "Start dzisiaj o 17:00. Zespoły można skompletować na miejscu.",
    author: "Samorząd",
  },
];

export const today = "2026-05-12";
export const clock = "09:55";

export type Entry = {
  day: string;
  start: string;
  end: string;
  name: string;
  detail: string;
  room?: number;
  courseId?: string;
  courseTone?: string;
  id?: string;
  sourceId?: string;
  convexId?: string;
  isPersonal?: boolean;
  canEdit?: boolean;
  eventType?: "lecture" | "assignment" | "exam" | "other";
  links?: string[];
};

const demoScheduleOffsets: Array<Omit<Entry, "day"> & { dayOffset: number }> = [
  {
    sourceId: "analysis",
    dayOffset: 0,
    start: "08:15",
    end: "09:45",
    name: rooms[2].name,
    detail: "Wykład · sala 1.38",
    room: 2,
    eventType: "lecture",
  },
  {
    sourceId: "algorithms",
    links: ["exam"],
    dayOffset: 0,
    start: "10:15",
    end: "11:45",
    name: rooms[0].name,
    detail: "Ćwiczenia · sala 2.04",
    room: 0,
    eventType: "lecture",
  },
  {
    sourceId: "databases",
    links: ["project"],
    dayOffset: 0,
    start: "12:15",
    end: "14:15",
    name: rooms[1].name,
    detail: "Laboratorium · sala 3.12",
    room: 1,
    eventType: "lecture",
  },
  {
    sourceId: "pixels",
    dayOffset: 0,
    start: "14:30",
    end: "15:30",
    name: "Zespół „Pixels”",
    detail: "Spotkanie · Discord",
    isPersonal: true,
    canEdit: true,
    eventType: "other",
  },
  {
    sourceId: "jam",
    dayOffset: 0,
    start: "17:00",
    end: "18:00",
    name: "Game Jam",
    detail: "Otwarcie · aula A",
    eventType: "other",
  },
  {
    sourceId: "exam",
    dayOffset: 1,
    start: "10:15",
    end: "11:00",
    name: "Kolokwium",
    detail: "Algorytmy · sala 2.04",
    room: 0,
    eventType: "exam",
  },
  {
    sourceId: "git",
    dayOffset: 2,
    start: "16:00",
    end: "17:00",
    name: "Warsztaty z Git",
    detail: "Sala 2.12",
    eventType: "other",
  },
  {
    sourceId: "project",
    dayOffset: 3,
    start: "12:00",
    end: "13:00",
    name: "Oddanie projektu",
    detail: "Bazy danych",
    room: 1,
    eventType: "assignment",
  },
  {
    sourceId: "tutorial",
    dayOffset: -1,
    start: "09:00",
    end: "10:30",
    name: rooms[2].name,
    detail: "Ćwiczenia · sala 1.01",
    room: 2,
    eventType: "lecture",
  },
];

// Daty planu są dniami kalendarzowymi, niezależnymi od strefy urządzenia.
export function addDays(day: string, count: number) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function buildDemoSchedule(baseDay: string): Entry[] {
  return demoScheduleOffsets.map(({ dayOffset, ...rest }) => ({
    ...rest,
    day: addDays(baseDay, dayOffset),
    canEdit: true,
  }));
}

export const schedule: Entry[] = buildDemoSchedule(today);

export type DemoConversation = {
  id: string;
  title: string;
  roleLabel: string;
  unread: boolean;
  messages: Array<{
    id: string;
    authorName: string;
    isMine: boolean;
    content: string;
    timeLabel: string;
  }>;
};

export const initialDemoConversations: DemoConversation[] = [
  {
    id: "demo-conv-1",
    title: "Ola Bąk",
    roleLabel: "Studentka · Grupa 2",
    unread: true,
    messages: [
      {
        id: "m1",
        authorName: "Ola Bąk",
        isMine: false,
        content:
          "Hej! Masz chwilę na wspólną powtórkę przed kolokwium z algorytmów?",
        timeLabel: "09:15",
      },
      {
        id: "m2",
        authorName: "Ty",
        isMine: true,
        content: "Jasne, o 16:00 w bibliotece?",
        timeLabel: "09:20",
      },
      {
        id: "m3",
        authorName: "Ola Bąk",
        isMine: false,
        content: "Super, zarezerwuję stolik na drugim piętrze!",
        timeLabel: "09:24",
      },
    ],
  },
  {
    id: "demo-conv-2",
    title: "Jan Kot",
    roleLabel: "Student · Projekt Bazy danych",
    unread: true,
    messages: [
      {
        id: "m4",
        authorName: "Jan Kot",
        isMine: false,
        content: "Wrzuciłem wstępny diagram ERD do repozytorium. Zerkniesz?",
        timeLabel: "Wczoraj, 19:40",
      },
    ],
  },
  {
    id: "demo-conv-3",
    title: "dr Anna Mazur",
    roleLabel: "Prowadząca · Algorytmy",
    unread: false,
    messages: [
      {
        id: "m5",
        authorName: "dr Anna Mazur",
        isMine: false,
        content: "Przypominam o materiałach z wykładu 6 w pokoju przedmiotu.",
        timeLabel: "Wczoraj, 12:10",
      },
    ],
  },
];

export type DemoForumThread = {
  id: string;
  title: string;
  content: string;
  courseName: string;
  tags: string[];
  authorName: string;
  createdLabel: string;
  isMine?: boolean;
  replies: Array<{
    id: string;
    authorName: string;
    content: string;
    createdLabel: string;
    isMine?: boolean;
  }>;
};

export const initialDemoForumThreads: DemoForumThread[] = [
  {
    id: "demo-thread-1",
    title: "Czy trzeba znać sortowanie przez scalanie na kolokwium?",
    content:
      "Przygotowuję się do jutrzejszego kolokwium z algorytmów. Czy wystarczy złożoność i idea, czy trzeba umieć rozpisać tablicę krok po kroku?",
    courseName: "Algorytmy",
    tags: ["Algorytmy", "Kolokwium"],
    authorName: "Ola Bąk",
    createdLabel: "Dzisiaj, 08:45",
    replies: [
      {
        id: "r1",
        authorName: "dr Anna Mazur",
        content:
          "Tak, proszę przećwiczyć rozpisanie kolejnych etapów scalania oraz oszacowanie złożoności pamięciowej.",
        createdLabel: "Dzisiaj, 09:10",
      },
      {
        id: "r2",
        authorName: "Piotr Maj",
        content:
          "W PDF-ie z wykładu 6 na stronie 4 jest dokładnie taki przykład krok po kroku.",
        createdLabel: "Dzisiaj, 09:22",
      },
    ],
  },
  {
    id: "demo-thread-2",
    title: "Czy można oddać projekt nr 2 z Baz danych w parach?",
    content:
      "W opisie zadania nie było wprost napisane o wielkości zespołów. Czy możemy oddać projekt w dwie osoby?",
    courseName: "Bazy danych",
    tags: ["Bazy danych", "Projekt"],
    authorName: "Jan Kot",
    createdLabel: "Wczoraj, 16:30",
    replies: [
      {
        id: "r3",
        authorName: "dr Michał Lis",
        content:
          "Tak, praca w parach jest mile widziana — wpiszcie obie osoby na stronie tytułowej raportu.",
        createdLabel: "Wczoraj, 17:05",
      },
    ],
  },
  {
    id: "demo-thread-3",
    title: "Jak przygotować się do wykładu o całkach oznaczonych?",
    content: "Które zadania z zestawu warto przerobić przed środowym wykładem?",
    courseName: "Analiza mat.",
    tags: ["Analiza mat."],
    authorName: "Ewa Wrona",
    createdLabel: "2 dni temu",
    replies: [
      {
        id: "r4",
        authorName: "prof. Adam Nowak",
        content:
          "Zacznij od trzech pierwszych przykładów z materiałów do wykładu i powtórz pochodną iloczynu.",
        createdLabel: "2 dni temu",
      },
    ],
  },
];

export type DemoNotification = {
  id: string;
  content: string;
  href: string;
  isRead: boolean;
  type: "new_message" | "forum_reply" | "new_material" | "new_announcement";
};

export const initialDemoNotifications: DemoNotification[] = [
  {
    id: "demo-notif-1",
    type: "new_message",
    content: "Ola Bąk: Super, zarezerwuję stolik na drugim piętrze!",
    href: "/messages",
    isRead: false,
  },
  {
    id: "demo-notif-2",
    type: "new_material",
    content: "Algorytmy · Sortowanie przez scalanie.pdf",
    href: "/courses?room=0",
    isRead: false,
  },
  {
    id: "demo-notif-3",
    type: "forum_reply",
    content: "dr Anna Mazur odpowiedziała w wątku o kolokwium",
    href: "/forum",
    isRead: false,
  },
  {
    id: "demo-notif-4",
    type: "new_announcement",
    content: "Dziekanat · Godziny pracy dziekanatu",
    href: "/announcements",
    isRead: true,
  },
];

export function weekOf(day: string) {
  const offset = (new Date(day).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(day, i - offset));
}

export function formatDate(day: string, options: Intl.DateTimeFormatOptions) {
  const label = new Date(day).toLocaleDateString("pl-PL", {
    ...options,
    timeZone: "UTC",
  });
  return label[0].toUpperCase() + label.slice(1);
}

export const dateLabel = (day: string) =>
  formatDate(day, { weekday: "long", day: "numeric", month: "long" });

export function minutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
