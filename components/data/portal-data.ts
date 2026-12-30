import {
  BookOpen,
  CalendarDays,
  Folder,
  House,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Settings,
  User,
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

// Old links used the position in this list instead of the course id.
export const legacyRoomNames = [
  "Algorytmy i struktury danych",
  "Bazy danych",
  "Analiza matematyczna",
  "Programowanie obiektowe",
  "Sieci komputerowe",
  "Systemy operacyjne",
  "Inżynieria oprogramowania",
  "Grafika komputerowa",
  "Sztuczna inteligencja",
  "Matematyka dyskretna",
  "Język angielski",
  "Etyka w IT",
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
