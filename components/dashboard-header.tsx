import {
  Bell,
  ChevronRight,
  Layers,
  Maximize,
  Minimize,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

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
    <header>
      <div className="brand">
        <Layers />
        Student Portal
      </div>
      <div className="crumb">
        <ChevronRight />
        {label}
      </div>
      <span className="end" />
      <button
        className="searchbar"
        aria-label="Szukaj w portalu"
        onClick={search}
      >
        <Search />
        <span>Szukaj</span>
        <kbd>⌘ K</kbd>
      </button>
      <button
        className="icon"
        aria-label="Powiadomienia"
        title="Powiadomienia"
        onClick={alerts}
      >
        <Bell />
      </button>
      <button
        className="icon"
        aria-label="Wygląd i nawigacja"
        title="Wygląd i nawigacja"
        onClick={customize}
      >
        <SlidersHorizontal />
      </button>
      <button
        className="icon desktop"
        aria-label={full ? "Zamknij pełny ekran" : "Pełny ekran"}
        onClick={fullscreen}
      >
        {full ? <Minimize /> : <Maximize />}
      </button>
    </header>
  );
}
