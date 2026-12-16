"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { eventSchema } from "@/lib/schemas/calendar";
import { type Entry } from "./portal-data";
import { PortalField, PortalInput, SubmitButton } from "./portal-form";
import { chip } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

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
  const { createEvent, updateEvent, removeEvent, setDay, open, today, isLive } =
    usePortal();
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
    onSubmit: async ({ value }) => {
      try {
        if (entry) {
          await updateEvent(entry, value);
        } else {
          await createEvent(value);
        }
        setDay(value.day);
        open(null);
        if (value.day !== today) router.push("/calendar");
      } catch {
        toast.error("Nie udało się zapisać wydarzenia.");
      }
    },
  });

  const roomHref = entry?.courseId
    ? `/courses?room=${entry.courseId}`
    : entry?.room !== undefined
      ? `/courses?room=${entry.room}`
      : null;

  return (
    <form
      className="flex flex-col gap-3.5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      {entry && !entry.isPersonal && (
        <div className="flex items-center justify-between gap-2 text-sm text-dim">
          {entry.detail}
          {roomHref && (
            <Link className="rounded-lg p-1 text-accent" href={roomHref}>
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
      <small>
        {isLive
          ? "Wydarzenie zapisze się na Twoim koncie w chmurze."
          : "Tryb demo · zmiany zapisują się lokalnie w przeglądarce."}
      </small>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(submitting) => (
          <SubmitButton disabled={submitting}>
            {submitting
              ? "Zapisywanie…"
              : entry
                ? "Zapisz zmiany"
                : "Dodaj do kalendarza"}
          </SubmitButton>
        )}
      </form.Subscribe>
      {entry && (entry.canEdit !== false || entry.id) && (
        <button
          type="button"
          className={chip}
          onClick={async () => {
            try {
              await removeEvent(entry);
              open(null);
            } catch {
              toast.error("Nie udało się usunąć wydarzenia.");
            }
          }}
        >
          Usuń wydarzenie
        </button>
      )}
    </form>
  );
}
