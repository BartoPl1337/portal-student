import { z } from "zod";

export const eventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Podaj nazwę wydarzenia.")
      .max(65, "Nazwa może mieć najwyżej 65 znaków."),
    day: z.iso
      .date("Wybierz dzień.")
      .refine(
        (day) => day >= "0002-01-01" && day <= "9998-12-31",
        "Wybierz poprawny rok.",
      ),
    start: z.iso.time({ precision: -1, error: "Podaj godzinę rozpoczęcia." }),
    end: z.iso.time({ precision: -1, error: "Podaj godzinę zakończenia." }),
  })
  .refine(({ start, end }) => !start || !end || end > start, {
    path: ["end"],
    message: "Koniec musi być później niż początek.",
  });
