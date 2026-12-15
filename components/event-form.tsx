"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { today, type Entry } from "./portal-data";
import { PortalField, PortalInput, SubmitButton } from "./portal-form";
import { chip } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

const eventSchema = z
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

const times = [
  { name: "start", label: "Od" },
  { name: "end", label: "Do" },
] as const;

export function EventForm({
  day,
  entry,
  start = "16:00",
  end = "16:45",
}: {
  day: string;
  entry?: Entry;
  start?: string;
  end?: string;
}) {
  const { setEvents, setDay, open } = usePortal();
  const router = useRouter();
  const form = useForm({
    defaultValues: {
      name: entry?.name ?? "",
      day,
      start: entry?.start ?? start,
      end: entry?.end ?? end,
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: eventSchema },
    onSubmit: ({ value }) => {
      const updated = {
        ...(entry ?? { id: crypto.randomUUID(), detail: "Własne wydarzenie" }),
        ...value,
        name: value.name.trim(),
      };
      setEvents((previous) =>
        entry
          ? previous.map((item) => (item === entry ? updated : item))
          : [...previous, updated],
      );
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
      {entry && !entry.id && (
        <div className="flex items-center justify-between gap-2 text-sm text-dim">
          {entry.detail}
          {entry.room !== undefined && (
            <Link
              className="rounded-lg p-1 text-accent"
              href={`/courses#room-${entry.room}`}
            >
              Otwórz pokój
            </Link>
          )}
        </div>
      )}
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
              <PortalInput
                {...props}
                type="date"
                required
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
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
      <small>Zmiany zapisują się w tej przeglądarce.</small>
      <SubmitButton>
        {entry ? "Zapisz zmiany" : "Dodaj do kalendarza"}
      </SubmitButton>
      {entry?.id && (
        <button
          type="button"
          className={chip}
          onClick={() => {
            setEvents((prev) => prev.filter((item) => item !== entry));
            open(null);
          }}
        >
          Usuń wydarzenie
        </button>
      )}
    </form>
  );
}
