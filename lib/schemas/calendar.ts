import { z } from "zod";
import { rooms } from "@/components/portal-data";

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

export const storedEventsSchema = z.array(
  z
    .object({
      name: z.string(),
      detail: z.string(),
      day: z.iso.date(),
      start: z.iso.time({ precision: -1 }),
      end: z.iso.time({ precision: -1 }),
      id: z.string().optional(),
      sourceId: z.string().optional(),
      links: z.array(z.string()).optional(),
      isPersonal: z.boolean().optional(),
      canEdit: z.boolean().optional(),
      eventType: z.enum(["lecture", "assignment", "exam", "other"]).optional(),
      room: z
        .number()
        .int()
        .min(0)
        .max(rooms.length - 1)
        .optional(),
    })
    .refine((entry) => entry.start < entry.end),
);

export type EventFormValues = z.infer<typeof eventSchema>;
