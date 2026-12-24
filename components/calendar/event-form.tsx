"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { today, type Entry } from "@/components/data/portal-data";
import {
  PortalField,
  PortalInput,
  SubmitButton,
} from "@/components/shared/portal-form";
import { chip } from "@/components/shared/portal-styles";
import { usePortal } from "@/components/layout/portal-context";
import { eventSchema } from "./event-schema";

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
              href={`/courses?room=${entry.room}`}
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
