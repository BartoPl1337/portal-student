"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { dateLabel, days, today } from "./portal-data";
import { PortalField, PortalInput, SubmitButton } from "./portal-form";
import { field as selectStyle } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

const eventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Podaj nazwę wydarzenia.")
      .max(65, "Nazwa może mieć najwyżej 65 znaków."),
    day: z.number().refine((day) => days.includes(day), "Wybierz dzień."),
    start: z.iso.time({ precision: -1, error: "Podaj godzinę rozpoczęcia." }),
    end: z.iso.time({ precision: -1, error: "Podaj godzinę zakończenia." }),
  })
  .refine(({ start, end }) => !start || !end || end > start, {
    path: ["end"],
    message: "Koniec musi być później niż początek.",
  });

export function DayOptions() {
  return days.map((day) => (
    <option key={day} value={day}>
      {dateLabel(day)}
    </option>
  ));
}

const times = [
  { name: "start", label: "Od" },
  { name: "end", label: "Do" },
] as const;

export function CreateEvent({ day }: { day: number }) {
  const { setEvents, setDay, open } = usePortal();
  const router = useRouter();
  const form = useForm({
    defaultValues: { name: "", day, start: "16:00", end: "16:45" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: eventSchema },
    onSubmit: ({ value }) => {
      const entry = {
        ...value,
        name: value.name.trim(),
        id: crypto.randomUUID(),
        detail: "Własne wydarzenie",
      };
      setEvents((previous) => [...previous, entry]);
      setDay(value.day);
      open(null);
      if (value.day !== today) router.push("/calendar");
    },
  });
  return (
    <form
      className="flex flex-col gap-3.5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => (
          <PortalField name={field.name} label="Nazwa" meta={field.state.meta}>
            {(props) => (
              <PortalInput
                {...props}
                autoFocus
                required
                maxLength={65}
                placeholder="Np. Nauka do kolokwium"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            )}
          </PortalField>
        )}
      </form.Field>
      <form.Field name="day">
        {(field) => (
          <PortalField name={field.name} label="Dzień" meta={field.state.meta}>
            {(props) => (
              <select
                {...props}
                className={selectStyle}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) =>
                  field.handleChange(Number(event.target.value))
                }
              >
                <DayOptions />
              </select>
            )}
          </PortalField>
        )}
      </form.Field>
      <div className="flex items-start gap-2.5">
        {times.map(({ name, label }) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <PortalField
                name={field.name}
                label={label}
                meta={field.state.meta}
              >
                {(props) => (
                  <PortalInput
                    {...props}
                    type="time"
                    required
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </PortalField>
            )}
          </form.Field>
        ))}
      </div>
      <small>Wydarzenie będzie widoczne do odświeżenia strony.</small>
      <SubmitButton>Dodaj do kalendarza</SubmitButton>
    </form>
  );
}
