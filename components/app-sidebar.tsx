import { glass, row } from "./portal-styles";
import { cn } from "@/lib/utils";
import {
  Ellipsis,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigation, rooms } from "./portal-data";

const tooltip =
  "after:pointer-events-none after:absolute after:top-1/2 after:left-[calc(100%+17px)] after:z-6 after:hidden after:-translate-y-1/2 after:rounded-xl after:border after:border-edge after:bg-solid after:px-3 after:py-[7px] after:text-[13px] after:font-medium after:whitespace-nowrap after:text-white after:shadow-[0_6px_25px_#0004] after:content-[attr(data-tip)] hover:after:block focus-visible:after:block";
const railItem =
  "relative flex h-[50px] min-h-[50px] shrink-0 items-center gap-0 rounded-full text-[14px] font-[520] whitespace-nowrap";
const navItem =
  "aria-[current=page]:bg-active aria-[current=page]:text-accent aria-[current=page]:shadow-[inset_0_1px_2px_#ffffff55,0_3px_10px_#02161c19]";
const dockItem = cn(
  navItem,
  "relative h-[55px] min-w-0 flex-1 flex-col justify-center gap-1 rounded-[19px] text-[11px] font-[520] aria-[current=page]:font-[550] [&_svg]:size-5",
);
const railLabel =
  "max-w-0 overflow-hidden opacity-0 [transition:opacity_.15s,max-width_.26s] expanded:max-w-[173px] expanded:opacity-100 expanded:[transition:opacity_.22s_.08s,max-width_.28s]";

export function Shortcuts({ sidebar = false }: { sidebar?: boolean }) {
  return rooms.map(({ short, icon: Icon }, index) => (
    <Link
      className={cn(
        "px-3 py-2 text-[14px] [&_svg]:w-[17px] [&_svg]:text-accent",
        sidebar
          ? "w-full rounded-xl font-[520] whitespace-nowrap"
          : "rounded-[18px] bg-hover hover:bg-active",
      )}
      key={short}
      href={`/courses#room-${index}`}
    >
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
          <Link className={row} key={href} href={href}>
            <Icon />
            {label}
          </Link>
        ))}
      <button className={row} onClick={customize}>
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
          className={
            mobile
              ? dockItem
              : cn(
                  railItem,
                  navItem,
                  !wide && tooltip,
                  "aria-[current=page]:font-[650] [&_svg]:mx-[15px] [&_svg]:size-[22px]",
                )
          }
          data-tip={label}
          aria-current={path === href ? "page" : undefined}
        >
          <Icon />
          <span className={mobile ? undefined : railLabel}>{label}</span>
          {count && (
            <span
              className={cn(
                "absolute min-w-[18px] rounded-full bg-accent text-center text-[11px] leading-[18px] font-[650] text-on-accent transition-[top,right] duration-250",
                mobile
                  ? "top-px right-[10%]"
                  : wide
                    ? "top-4 right-[15px]"
                    : "top-[3px] right-px",
              )}
            >
              {count}
            </span>
          )}
        </Link>
      ));
  }
  return (
    <>
      <aside
        className={cn(
          glass,
          "z-2 flex max-h-full flex-none flex-col gap-3 self-center [background:var(--rail)] p-[11px] duration-320 ease-[cubic-bezier(0.2,0.8,0.2,1)] mobile:hidden [@media(max-height:590px)]:overflow-auto [@media(max-height:590px)]:[scrollbar-width:none]",
          wide
            ? "w-[244px] rounded-[26px] compact:w-[210px]"
            : "w-[76px] rounded-[38px]",
        )}
      >
        <div
          className={cn(
            railItem,
            "mb-1 after:absolute after:inset-x-2 after:-bottom-2 after:h-px after:bg-rule",
          )}
        >
          <button
            id="expand"
            className={cn(
              tooltip,
              "h-[50px] w-[52px] flex-none justify-center rounded-3xl text-dim [&_svg]:size-[22px]",
            )}
            aria-controls="rail"
            aria-expanded={wide}
            aria-label={label}
            data-tip={label}
            onClick={toggle}
          >
            {wide ? <PanelLeftClose /> : <PanelLeftOpen />}
          </button>
          <strong className={cn(railLabel, "text-[17px] tracking-[-0.6px]")}>
            Student Portal
          </strong>
        </div>
        <nav
          className="flex flex-col gap-[5px] short:gap-px [@media(max-height:590px)]:shrink-0"
          id="rail"
          aria-label="Menu"
        >
          {links(false)}
        </nav>
        <div
          className={cn(
            "flex-none overflow-hidden [transition:max-height_.33s,opacity_.18s,margin_.28s] short:invisible",
            wide
              ? "mt-1 max-h-[174px] short:mt-0 short:max-h-0 short:opacity-0"
              : "-mt-3 max-h-0 opacity-0",
          )}
          inert={!wide}
        >
          <small className="mx-3 mt-0 mb-[7px]">Ostatnie pokoje</small>
          <Shortcuts sidebar />
        </div>
        <Link
          href="/profile"
          className={cn(
            railItem,
            !wide && tooltip,
            "mt-auto before:absolute before:inset-x-2 before:-top-1.5 before:h-px before:bg-rule expanded:mt-[5px]",
          )}
          data-tip="Mój profil"
          aria-label="Mój profil"
        >
          <span className="mx-[9px] grid size-[34px] flex-none place-items-center rounded-full bg-accent text-[13px] font-[650] text-on-accent">
            {initials}
          </span>
          <span className={cn(railLabel, "text-ellipsis")}>
            {name}
            <small className="mt-0 text-[12px]">Informatyka · Grupa 2</small>
          </span>
        </Link>
      </aside>
      <aside
        className={cn(
          glass,
          "z-2 order-2 hidden w-full max-w-[530px] flex-none rounded-3xl [background:var(--rail)] p-[5px] mobile:flex",
        )}
      >
        <nav className="flex w-full gap-px" aria-label="Menu">
          {links(true)}
          <button
            className={dockItem}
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
