import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ListFilter,
  ZoomIn,
  Scan,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CalendarTitle } from "./calendar-title";
import { CalendarFilters } from "./calendar-filters";
import { monthStart } from "./calendar-layout";
import { addDays } from "@/lib/calendar-dates";
import { usePortal } from "@/components/layout/portal-context";

export function CalendarToolbar({
  hidden,
  hide,
  zoomed,
  setZoomed,
  collapsed,
  setCollapsed,
  select,
  edit,
}: {
  hidden: string[];
  hide: (value: string[]) => void;
  zoomed: boolean;
  setZoomed: (value: boolean) => void;
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
  select: (id: string) => void;
  edit: (day: string) => void;
}) {
  const { day, setDay, today, view, setView } = usePortal();
  const [filters, showFilters] = useState(false);
  const weekly = view === "Tydzień";
  const monthly = view === "Miesiąc";
  function navigate(offset: number) {
    setDay(
      monthly
        ? monthStart(day, offset)
        : addDays(day, offset * (weekly ? 7 : 1)),
    );
    select("");
  }
  const zoomLabel = zoomed ? "Dopasuj do ekranu" : "Powiększ siatkę";
  const panelLabel = collapsed
    ? "Pokaż panel szczegółów"
    : "Ukryj panel szczegółów";
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-1.5 mobile:gap-0.5 mobile:grid mobile:grid-cols-[1fr_auto_auto_auto_auto]">
        <CalendarTitle day={day} view={view} />
        <div className="order-last col-span-full mt-2 flex w-full items-center gap-1 @min-[880px]:order-none @min-[880px]:mt-0 @min-[880px]:mr-auto @min-[880px]:w-auto">
          <div className="flex rounded-xl border border-rule bg-black/10 p-1">
            {["Dzień", "Tydzień", "Miesiąc"].map((label) => (
              <Button
                variant="segment"
                key={label}
                aria-pressed={view === label}
                onClick={() => {
                  setView(label);
                  select("");
                }}
                className="rounded-lg px-3 py-1.5 font-semibold text-dim mobile:px-2"
              >
                {label}
              </Button>
            ))}
          </div>
          <button
            aria-label="Filtry"
            aria-expanded={filters}
            onClick={() => showFilters(!filters)}
            className="ml-auto gap-1.5 rounded-xl p-2 text-[13px] aria-expanded:bg-hover [&_svg]:size-4"
          >
            <ListFilter />
            <span className="max-[380px]:hidden">Filtry</span>
            {hidden.length || null}
          </button>
          {!monthly && (
            <Button
              variant="icon-round"
              aria-label={zoomLabel}
              title={zoomLabel}
              className={cn("mobile:hidden", zoomed && "bg-active text-accent")}
              onClick={() => setZoomed(!zoomed)}
            >
              {zoomed ? <Scan /> : <ZoomIn />}
            </Button>
          )}
          <Button
            variant="icon-round"
            aria-label={panelLabel}
            aria-expanded={!collapsed}
            title={panelLabel}
            className="hidden @min-[900px]:flex"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <PanelRightOpen /> : <PanelRightClose />}
          </Button>
        </div>
        <Button
          variant="icon-round"
          className="max-[355px]:p-1"
          aria-label={`Poprzedni ${view.toLowerCase()}`}
          onClick={() => navigate(-1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="chip"
          className="mobile:px-2 mobile:py-2 mobile:text-xs"
          onClick={() => {
            setDay(today);
            select("");
          }}
        >
          Dziś
        </Button>
        <Button
          variant="icon-round"
          className="max-[355px]:p-1"
          aria-label={`Następny ${view.toLowerCase()}`}
          onClick={() => navigate(1)}
        >
          <ChevronRight />
        </Button>
        <Button
          variant="primary"
          className="ml-2 mobile:ml-0 mobile:p-2"
          aria-label="Dodaj wydarzenie"
          onClick={() => edit(day)}
        >
          <Plus />
          <span className="compact:hidden">Wydarzenie</span>
        </Button>
      </div>
      {filters && <CalendarFilters hidden={hidden} hide={hide} />}
    </>
  );
}
