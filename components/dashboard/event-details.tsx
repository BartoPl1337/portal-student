import { chip, primaryButton } from "@/components/shared/portal-styles";
import Link from "next/link";
import { dateLabel, type Entry } from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";

export function EventDetails({ entry }: { entry: Entry }) {
  const { open, setEvents, setDay } = usePortal();
  const { day, start, end, detail, room, id } = entry;

  function remove() {
    setEvents((previous) => previous.filter((item) => item.id !== id));
    open(null);
  }

  return (
    <>
      <p>
        {dateLabel(day)}, {start}–{end}
        <br />
        {detail}
      </p>
      {id ? (
        <button className={chip} onClick={remove}>
          Usuń własne wydarzenie
        </button>
      ) : room !== undefined ? (
        <Link className={primaryButton} href={`/courses?room=${room}`}>
          Otwórz pokój
        </Link>
      ) : (
        <Link
          className={primaryButton}
          href="/calendar"
          onClick={() => setDay(day)}
        >
          Otwórz kalendarz
        </Link>
      )}
    </>
  );
}
