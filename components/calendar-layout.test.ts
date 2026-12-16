import { describe, expect, it } from "vitest";
import {
  calendarRange,
  category,
  eventId,
  linkedEvents,
  monthStart,
  timeAt,
} from "./calendar-layout";
import {
  addDays,
  buildDemoSchedule,
  minutes,
  weekOf,
  type Entry,
} from "./portal-data";

describe("calendar-layout i helpery dat", () => {
  it("addDays poprawnie przechodzi przez miesiąc, rok i rok przestępny", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2024-02-29", 1)).toBe("2024-03-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("weekOf zwraca tydzień od poniedziałku do niedzieli także gdy wejściem jest niedziela", () => {
    // 2026-05-17 to niedziela, tydzień to 2026-05-11 .. 2026-05-17
    const weekFromSunday = weekOf("2026-05-17");
    expect(weekFromSunday).toHaveLength(7);
    expect(weekFromSunday[0]).toBe("2026-05-11");
    expect(weekFromSunday[6]).toBe("2026-05-17");

    // 2026-05-11 to poniedziałek
    expect(weekOf("2026-05-11")).toEqual(weekFromSunday);
  });

  it("monthStart wyznacza pierwszy dzień miesiąca z przesunięciem", () => {
    expect(monthStart("2026-12-16", 0)).toBe("2026-12-01");
    expect(monthStart("2026-12-16", 1)).toBe("2027-01-01");
    expect(monthStart("2026-01-15", -1)).toBe("2025-12-01");
  });

  it("minutes i timeAt są wzajemnie spójne", () => {
    expect(minutes("08:15")).toBe(495);
    expect(timeAt(495)).toBe("08:15");
    expect(timeAt(0)).toBe("00:00");
    expect(timeAt(23 * 60 + 59)).toBe("23:59");
  });

  it("calendarRange dopasowuje okno z marginesem min. 6h i obsługuje pustą listę", () => {
    expect(calendarRange([], true)).toEqual({ start: 8, end: 19 });
    const single: Entry[] = [
      {
        day: "2026-12-16",
        start: "10:15",
        end: "11:45",
        name: "Ćwiczenia",
        detail: "Sala 2.04",
      },
    ];
    const fitted = calendarRange(single, true);
    expect(fitted.end - fitted.start).toBeGreaterThanOrEqual(6);
    expect(fitted.start).toBeLessThanOrEqual(10);
    expect(fitted.end).toBeGreaterThanOrEqual(12);
  });

  it("category, eventId i linkedEvents klasyfikują zajęcia, wydarzenia własne i uczelniane", () => {
    const courseEv: Entry = {
      convexId: "c1",
      courseId: "course-1",
      day: "2026-12-16",
      start: "10:00",
      end: "11:00",
      name: "Algorytmy",
      detail: "Sala 2.04",
      links: ["e1"],
    };
    const personalEv: Entry = {
      id: "p1",
      isPersonal: true,
      day: "2026-12-16",
      start: "14:00",
      end: "15:00",
      name: "Nauka",
      detail: "Własne",
    };
    const uniEv: Entry = {
      sourceId: "e1",
      day: "2026-12-17",
      start: "17:00",
      end: "18:00",
      name: "Game Jam",
      detail: "Aula A",
    };

    expect(category(courseEv).name).toBe("Zajęcia");
    expect(category(personalEv).name).toBe("Własne wydarzenia");
    expect(category(uniEv).name).toBe("Wydarzenia uczelniane");
    expect(eventId(courseEv)).toBe("c1");
    expect(eventId(personalEv)).toBe("p1");
    expect(linkedEvents(courseEv, [courseEv, personalEv, uniEv])).toEqual([
      uniEv,
    ]);
  });

  it("buildDemoSchedule przesuwa przykładowe wydarzenia względem zadanej daty", () => {
    const generated = buildDemoSchedule("2026-12-16");
    expect(generated.some((ev) => ev.day === "2026-12-16")).toBe(true);
    expect(generated.some((ev) => ev.day === "2026-12-17")).toBe(true);
    expect(generated.some((ev) => ev.day === "2026-12-15")).toBe(true);
  });
});
