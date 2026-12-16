import { describe, expect, it } from "vitest";
import {
  formatFileSize,
  formatRelativeDue,
  localDateTimeToMs,
  msToLocalDay,
  msToLocalTime,
  toLocalDayIso,
  toLocalTimeHm,
} from "./date-time";

describe("date-time helpers", () => {
  it("konwertuje datę i godzinę lokalną do ms i z powrotem bez straty", () => {
    const ms = localDateTimeToMs("2026-12-16", "09:05");
    expect(msToLocalDay(ms)).toBe("2026-12-16");
    expect(msToLocalTime(ms)).toBe("09:05");
  });

  it("formatuje datę i godzinę z zerem wiodącym", () => {
    const d = new Date(2026, 0, 5, 7, 3);
    expect(toLocalDayIso(d)).toBe("2026-01-05");
    expect(toLocalTimeHm(d)).toBe("07:03");
  });

  it("formatuje rozmiary plików w B, kB i MB", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1500)).toBe("1,5 kB");
    expect(formatFileSize(2_500_000)).toBe("2,5 MB");
  });

  it("wyznacza etykiety Dzisiaj, Jutro oraz datę dla dalszych terminów", () => {
    const todayIso = "2026-12-16";
    expect(
      formatRelativeDue(localDateTimeToMs("2026-12-16", "18:00"), todayIso),
    ).toBe("Dzisiaj");
    expect(
      formatRelativeDue(localDateTimeToMs("2026-12-17", "10:00"), todayIso),
    ).toBe("Jutro");
    const later = formatRelativeDue(
      localDateTimeToMs("2026-12-20", "12:00"),
      todayIso,
    );
    expect(later).toContain("20");
  });
});
