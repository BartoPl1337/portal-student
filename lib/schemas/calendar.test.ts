import { describe, expect, it } from "vitest";
import { eventSchema, storedEventsSchema } from "./calendar";

describe("eventSchema", () => {
  it("akceptuje poprawne wydarzenie i przycina białe znaki z nazwy", () => {
    const result = eventSchema.safeParse({
      name: "  Nauka do kolokwium  ",
      day: "2026-05-12",
      start: "10:15",
      end: "11:45",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Nauka do kolokwium");
    }
  });

  it("akceptuje nazwę o długości dokładnie 65 znaków po przycięciu", () => {
    const exact = "A".repeat(65);
    const result = eventSchema.safeParse({
      name: `  ${exact}  `,
      day: "2024-02-29", // rok przestępny
      start: "08:00",
      end: "08:01",
    });
    expect(result.success).toBe(true);
  });

  it("odrzuca nazwę złożoną z samych spacji lub dłuższą niż 65 znaków", () => {
    expect(
      eventSchema.safeParse({
        name: "   ",
        day: "2026-05-12",
        start: "10:00",
        end: "11:00",
      }).success,
    ).toBe(false);

    expect(
      eventSchema.safeParse({
        name: "A".repeat(66),
        day: "2026-05-12",
        start: "10:00",
        end: "11:00",
      }).success,
    ).toBe(false);
  });

  it("odrzuca end <= start z komunikatem przypisanym do pola end", () => {
    for (const [start, end] of [
      ["12:00", "12:00"],
      ["14:30", "13:00"],
    ]) {
      const result = eventSchema.safeParse({
        name: "Spotkanie",
        day: "2026-05-12",
        start,
        end,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(["end"]);
        expect(result.error.issues[0]?.message).toBe(
          "Koniec musi być później niż początek.",
        );
      }
    }
  });

  it("odrzuca rok spoza dozwolonego zakresu i błędny format ISO", () => {
    for (const day of ["0001-12-31", "9999-01-01", "2026-02-30", "12.05.2026"]) {
      expect(
        eventSchema.safeParse({
          name: "Test",
          day,
          start: "09:00",
          end: "10:00",
        }).success,
      ).toBe(false);
    }
  });
});

describe("storedEventsSchema", () => {
  it("waliduje poprawną tablicę zapisanych wydarzeń", () => {
    const result = storedEventsSchema.safeParse([
      {
        id: "ev-1",
        name: "Wykład",
        detail: "Sala 1.38",
        day: "2026-12-16",
        start: "08:15",
        end: "09:45",
        room: 0,
        links: ["exam"],
        isPersonal: false,
      },
    ]);
    expect(result.success).toBe(true);
  });

  it("odrzuca niepoprawny indeks pokoju lub odwrócone godziny", () => {
    expect(
      storedEventsSchema.safeParse([
        {
          name: "Zły pokój",
          detail: "Opis",
          day: "2026-12-16",
          start: "08:00",
          end: "09:00",
          room: 999,
        },
      ]).success,
    ).toBe(false);

    expect(
      storedEventsSchema.safeParse([
        {
          name: "Zły czas",
          detail: "Opis",
          day: "2026-12-16",
          start: "10:00",
          end: "09:00",
        },
      ]).success,
    ).toBe(false);
  });
});
