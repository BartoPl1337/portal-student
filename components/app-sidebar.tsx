import {
  Ellipsis,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigation, rooms } from "./portal-data";

export function Shortcuts() {
  return rooms.map(({ short, icon: Icon }, index) => (
    <Link className="shortcut" key={short} href={`/courses#room-${index}`}>
      <Icon />
      {short}
    </Link>
  ));
}

export function MoreMenu({ customize }: { customize: () => void }) {
  return (
    <>
      {navigation
        .filter((item) => !item.dock)
        .map(({ label, href, icon: Icon }) => (
          <Link className="row" key={href} href={href}>
            <Icon />
            {label}
          </Link>
        ))}
      <button className="row" onClick={customize}>
        <SlidersHorizontal />
        Wygląd i nawigacja
      </button>
    </>
  );
}

export function AppSidebar({
  wide,
  toggle,
  more,
  name,
}: {
  wide: boolean;
  toggle: () => void;
  more: () => void;
  name: string;
}) {
  const path = usePathname();
  const label = wide ? "Zwiń menu" : "Rozwiń menu";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  function links(mobile: boolean) {
    return navigation
      .filter((item) => (mobile ? item.dock : !item.secondary))
      .map(({ label, href, icon: Icon, count }) => (
        <Link
          key={href}
          href={href}
          aria-label={count ? `${label}, nieprzeczytane: ${count}` : label}
          data-tip={label}
          aria-current={path === href ? "page" : undefined}
        >
          <Icon />
          <span className="label">{label}</span>
          {count && <span className="count">{count}</span>}
        </Link>
      ));
  }
  return (
    <>
      <aside className="side desktop">
        <div className="sidehead">
          <button
            id="expand"
            aria-controls="rail"
            aria-expanded={wide}
            aria-label={label}
            data-tip={label}
            onClick={toggle}
          >
            {wide ? <PanelLeftClose /> : <PanelLeftOpen />}
          </button>
          <strong className="label">Student Portal</strong>
        </div>
        <nav id="rail" aria-label="Menu">
          {links(false)}
        </nav>
        <div className="recent" inert={!wide}>
          <small>Ostatnie pokoje</small>
          <Shortcuts />
        </div>
        <Link
          href="/profile"
          className="profile"
          data-tip="Mój profil"
          aria-label="Mój profil"
        >
          <span className="avatar">{initials}</span>
          <span className="label">
            {name}
            <small>Informatyka · Grupa 2</small>
          </span>
        </Link>
      </aside>
      <aside className="side dock">
        <nav aria-label="Menu">
          {links(true)}
          <button
            onClick={more}
            aria-current={
              navigation.some((item) => !item.dock && item.href === path)
                ? "page"
                : undefined
            }
          >
            <Ellipsis />
            <span>Więcej</span>
          </button>
        </nav>
      </aside>
    </>
  );
}
