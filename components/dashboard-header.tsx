import { brand, iconButton } from "./portal-styles";
import { cn } from "@/lib/utils";
import {
  Bell,
  ChevronRight,
  Layers,
  type LucideIcon,
  Maximize,
  Minimize,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

function HeaderAction({
  label,
  icon: Icon,
  onClick,
  desktopOnly,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  desktopOnly?: boolean;
}) {
  return (
    <button
      className={cn(iconButton, desktopOnly && "mobile:hidden")}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <Icon />
    </button>
  );
}

export function DashboardHeader({
  label,
  search,
  alerts,
  customize,
}: {
  label: string;
  search: () => void;
  alerts: () => void;
  customize: () => void;
}) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast.error("Tryb pełnoekranowy jest niedostępny.");
    }
  }
  return (
    <header className="mb-7 flex h-[78px] items-center gap-[7px] border-b border-rule compact:mb-5 compact:h-[62px] short:mb-[19px] short:h-[54px] mobile:h-[57px] mobile:gap-0.5">
      <div className={cn(brand, "expanded:hidden")}>
        <Layers />
        Student Portal
      </div>
      <div className="ml-1 flex items-center gap-2 text-[14px] text-dim compact:hidden expanded:ml-0 expanded:flex expanded:text-[16px] expanded:font-semibold expanded:text-ink expanded:before:size-[7px] expanded:before:rounded-full expanded:before:bg-accent">
        <ChevronRight className="w-[15px] expanded:hidden" />
        {label}
      </div>
      <span className="ml-auto" />
      <button
        className="gap-2 rounded-3xl bg-[#ffffff0b] py-[7px] pr-2.5 pl-[13px] text-[14px] text-dim inset-ring inset-ring-rule hover:bg-hover mobile:bg-transparent mobile:p-[7px] mobile:inset-ring-0"
        aria-label="Szukaj w portalu"
        onClick={search}
      >
        <Search className="w-4 mobile:w-[18px]" />
        <span className="mobile:hidden">Szukaj</span>
        <kbd className="ml-7 rounded-md bg-hover px-1.5 py-0.5 font-sans text-[12px] leading-[normal] compact:hidden">
          ⌘ K
        </kbd>
      </button>
      <HeaderAction label="Powiadomienia" icon={Bell} onClick={alerts} />
      <HeaderAction
        label="Wygląd i nawigacja"
        icon={SlidersHorizontal}
        onClick={customize}
      />
      <HeaderAction
        label={full ? "Zamknij pełny ekran" : "Pełny ekran"}
        icon={full ? Minimize : Maximize}
        onClick={fullscreen}
        desktopOnly
      />
    </header>
  );
}
