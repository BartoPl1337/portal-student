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
} from "lucide-react";

export const unreadMessages = 4;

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
    count: unreadMessages,
  },
  { label: "Mój profil", href: "/profile", icon: User, secondary: true },
  { label: "Ustawienia", href: "/settings", icon: Settings, secondary: true },
];

export const rooms = [
  {
    name: "Algorytmy i struktury danych",
    short: "Algorytmy",
    icon: Workflow,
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
      instructor: "dr Marta Zielińska",
      tone: "#e7a26f",
    },
    {
      name: "Sieci komputerowe",
      short: "Sieci",
      icon: Network,
      instructor: "mgr Piotr Wiśniewski",
      tone: "#64b9ee",
    },
    {
      name: "Systemy operacyjne",
      short: "Systemy",
      icon: Terminal,
      instructor: "dr Paweł Wójcik",
      tone: "#85bf90",
    },
    {
      name: "Inżynieria oprogramowania",
      short: "Inżynieria",
      icon: GitBranch,
      instructor: "dr Ewa Kamińska",
      tone: "#c58ce2",
    },
    {
      name: "Grafika komputerowa",
      short: "Grafika",
      icon: Box,
      instructor: "mgr Julia Kowal",
      tone: "#ea869b",
    },
    {
      name: "Sztuczna inteligencja",
      short: "AI",
      icon: BrainCircuit,
      instructor: "prof. Jan Król",
      tone: "#82b0f4",
    },
    {
      name: "Matematyka dyskretna",
      short: "Matematyka",
      icon: Binary,
      instructor: "dr Alicja Wróbel",
      tone: "#63c7ba",
    },
    {
      name: "Język angielski",
      short: "Angielski",
      icon: Languages,
      instructor: "mgr Olga Kaczmarek",
      tone: "#daac62",
    },
    {
      name: "Etyka w IT",
      short: "Etyka",
      icon: Scale,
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
  { name: "Kolokwium", course: "Algorytmy", date: "Jutro", urgent: true },
  {
    name: "Projekt nr 2",
    course: "Bazy danych",
    date: "15 maja",
    urgent: false,
  },
  { name: "Esej", course: "Etyka w IT", date: "20 maja", urgent: false },
];

export const news = [
  {
    title: "Godziny pracy dziekanatu",
    text: "We wtorek, 12 maja, dziekanat będzie czynny od 10:00 do 14:00.",
    author: "Dziekanat",
  },
  {
    title: "Zapisy na warsztaty z Git",
    text: "Spotykamy się w czwartek o 16:00 w sali 2.12. Zabierz własny laptop.",
    author: "Koło programistów",
  },
  {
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
  id?: string;
  sourceId?: string;
  links?: string[];
};
export const schedule: Entry[] = [
  {
    sourceId: "analysis",
    day: "2026-05-12",
    start: "08:15",
    end: "09:45",
    name: rooms[2].name,
    detail: "Wykład · sala 1.38",
    room: 2,
  },
  {
    sourceId: "algorithms",
    links: ["exam"],
    day: "2026-05-12",
    start: "10:15",
    end: "11:45",
    name: rooms[0].name,
    detail: "Ćwiczenia · sala 2.04",
    room: 0,
  },
  {
    sourceId: "databases",
    links: ["project"],
    day: "2026-05-12",
    start: "12:15",
    end: "14:15",
    name: rooms[1].name,
    detail: "Laboratorium · sala 3.12",
    room: 1,
  },
  {
    sourceId: "pixels",
    day: "2026-05-12",
    start: "14:30",
    end: "15:30",
    name: "Zespół „Pixels”",
    detail: "Spotkanie · Discord",
  },
  {
    sourceId: "jam",
    day: "2026-05-12",
    start: "17:00",
    end: "18:00",
    name: "Game Jam",
    detail: "Otwarcie · aula A",
  },
  {
    sourceId: "exam",
    day: "2026-05-13",
    start: "10:15",
    end: "11:00",
    name: "Kolokwium",
    detail: "Algorytmy · sala 2.04",
    room: 0,
  },
  {
    sourceId: "git",
    day: "2026-05-14",
    start: "16:00",
    end: "17:00",
    name: "Warsztaty z Git",
    detail: "Sala 2.12",
  },
  {
    sourceId: "project",
    day: "2026-05-15",
    start: "12:00",
    end: "13:00",
    name: "Oddanie projektu",
    detail: "Bazy danych",
    room: 1,
  },
  {
    sourceId: "tutorial",
    day: "2026-05-11",
    start: "09:00",
    end: "10:30",
    name: rooms[2].name,
    detail: "Ćwiczenia · sala 1.01",
    room: 2,
  },
];

// Daty planu są dniami kalendarzowymi, niezależnymi od strefy urządzenia.
export function addDays(day: string, count: number) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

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
