import { brand } from "./portal-styles";
import { cn } from "@/lib/utils";
import {
  Bell,
  ChevronRight,
  Layers,
  type LucideIcon,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { Button } from "./ui/button";

function HeaderAction({
  label,
  icon: Icon,
  onClick,
  badge,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  badge?: number;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative size-[37px] rounded-full hover:bg-hover hover:text-ink mobile:size-[33px] [&_svg]:size-[19px]"
      aria-label={badge ? `${label}, nieprzeczytane: ${badge}` : label}
      title={label}
      onClick={onClick}
    >
      <Icon />
      {badge !== undefined && badge > 0 && (
        <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent" />
      )}
    </Button>
  );
}

export function DashboardHeader({
  label,
  search,
  alerts,
  alertCount = 0,
  customize,
  light,
  toggleTheme,
}: {
  label: string;
  search: () => void;
  alerts: () => void;
  alertCount?: number;
  customize: () => void;
  light: boolean;
  toggleTheme: () => void;
}) {
  return (
    <header className="mb-7 flex h-[78px] items-center gap-[7px] border-b border-rule compact:mb-5 compact:h-[62px] short:mb-[19px] short:h-[54px] mobile:h-[57px] mobile:gap-0.5">
      <div className={cn(brand, "expanded:hidden")}>
        <Layers className="max-[360px]:hidden" />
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
      <HeaderAction
        label="Powiadomienia"
        icon={Bell}
        onClick={alerts}
        badge={alertCount}
      />
      <HeaderAction
        label="Wygląd i nawigacja"
        icon={SlidersHorizontal}
        onClick={customize}
      />
      <HeaderAction
        label={light ? "Włącz tryb ciemny" : "Włącz tryb jasny"}
        icon={light ? Moon : Sun}
        onClick={toggleTheme}
      />
    </header>
  );
}
