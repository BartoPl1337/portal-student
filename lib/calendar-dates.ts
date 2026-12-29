// Daty planu są dniami kalendarzowymi, niezależnymi od strefy urządzenia.
export function addDays(day: string, count: number) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export function weekOf(day: string) {
  const offset = (new Date(day).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(day, i - offset));
}

export function formatDate(day: string, options: Intl.DateTimeFormatOptions) {
  const label = new Date(day).toLocaleDateString("pl-PL", {
    ...options,
    timeZone: "UTC",
  });
  return label[0].toUpperCase() + label.slice(1);
}

export const dateLabel = (day: string) =>
  formatDate(day, { weekday: "long", day: "numeric", month: "long" });

export function minutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
