import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import { pl } from "date-fns/locale/pl";
import { useEffect, useState } from "react";

const options = { in: tz("Europe/Warsaw"), locale: pl };

export function usePortalTime(initialTime: number) {
  const [now, setNow] = useState(initialTime);

  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      timer = window.setTimeout(refresh, 60_000 - (time % 60_000));
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  return {
    today: format(now, "yyyy-MM-dd", options),
    clock: format(now, "HH:mm", options),
    todayLabel: format(now, "EEEE, d MMMM", options),
  };
}
