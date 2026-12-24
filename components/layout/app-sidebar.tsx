import { moreLinks } from "./more-menu";
import { glass } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { Ellipsis, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { dockItem, railItem, tooltip, railLabel } from "./sidebar-styles";
import { NavigationLinks } from "./navigation-links";
import { Shortcuts } from "./shortcuts";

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
  return (
    <>
      <aside
        className={cn(
          glass,
          "z-2 flex max-h-[calc(100dvh-28px)] flex-none flex-col gap-3 self-center [background:var(--rail)] p-[11px] duration-320 ease-[cubic-bezier(0.2,0.8,0.2,1)] mobile:hidden [scrollbar-width:none]",
          wide
            ? "w-[244px] overflow-auto rounded-[26px] compact:w-[210px]"
            : "w-[76px] rounded-[38px] [@media(max-height:480px)]:overflow-auto",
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
          className="flex shrink-0 flex-col gap-[clamp(1px,4dvh-27px,5px)]"
          id="rail"
          aria-label="Menu"
        >
          <NavigationLinks mode={wide ? "expanded" : "compact"} />
        </nav>
        <div
          className={cn(
            "grid flex-none [transition:grid-template-rows_.33s,opacity_.18s,margin_.28s]",
            wide ? "mt-1 grid-rows-[1fr]" : "-mt-3 grid-rows-[0fr] opacity-0",
          )}
          inert={!wide}
        >
          <div className="min-h-0 min-w-0 overflow-hidden">
            <small className="mx-3 mt-0 mb-[7px] whitespace-nowrap">
              Ostatnie pokoje
            </small>
            <Shortcuts sidebar />
          </div>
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
          <NavigationLinks mode="dock" />
          <button
            className={dockItem}
            onClick={more}
            aria-current={
              moreLinks.some((item) => item.href === path) ? "page" : undefined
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
