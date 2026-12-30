import { z } from "zod";
import { timeExists } from "./calendar-layout";

const skippedTime = "Ta godzina nie istnieje tego dnia z powodu zmiany czasu.";

const endTime = z.iso.time({
  precision: -1,
  error: "Podaj godzinę zakończenia.",
  abort: true,
});

export const eventSchema = (
  today: string,
  clock: string,
  original?: { day: string; start: string; end: string },
) =>
  z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "Podaj nazwę wydarzenia.")
        .max(65, "Nazwa może mieć najwyżej 65 znaków."),
      day: z.iso
        .date({ error: "Wybierz dzień.", abort: true })
        .refine((day) => day >= "0002-01-01" && day <= "9998-12-31", {
          error: "Wybierz poprawny rok.",
          abort: true,
        })
        .refine(
          (day) => day >= today || day === original?.day,
          "Wybierz dzisiejszą lub późniejszą datę.",
        ),
      start: z.iso.time({
        precision: -1,
        error: "Podaj godzinę rozpoczęcia.",
        abort: true,
      }),
      end: original?.end === "" ? endTime.or(z.literal("")) : endTime,
    })
    .refine(
      ({ day, start }) =>
        (day === original?.day && start === original.start) ||
        day > today ||
        (day === today && start > clock) ||
        (day < today && day !== original?.day),
      {
        path: ["start"],
        message: "Wybierz przyszły termin rozpoczęcia.",
      },
    )
    .refine(({ start, end }) => !start || !end || end > start, {
      path: ["end"],
      message:
        "Koniec musi być później niż początek, tego samego dnia. Wydarzenie przez północ podziel na dwa.",
    })
    .refine(({ day, start }) => timeExists(day, start), {
      path: ["start"],
      message: skippedTime,
    })
    .refine(({ day, end }) => !end || timeExists(day, end), {
      path: ["end"],
      message: skippedTime,
    });
