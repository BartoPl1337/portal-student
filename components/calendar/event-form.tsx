"use client";
import { Button } from "@/components/ui/button";
import type { CalendarEvent } from "./types";
import { useState } from "react";
import { addDays, minutes } from "@/lib/calendar-dates";
import { revalidateLogic, useForm, useStore } from "@tanstack/react-form";
import { ConvexError } from "convex/values";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import {
  eventStart,
  eventEnd,
  eventTimestamp,
  timeAt,
} from "./calendar-layout";
import { useRouter } from "next/navigation";
import {
  PortalField,
  PortalInput,
  SubmitButton,
} from "@/components/shared/portal-form";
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
  entry?: CalendarEvent;
  start?: string;
  end?: string;
}) {
  const createEvent = useMutation(api.calendar.createEvent);
  const updateEvent = useMutation(api.calendar.updateEvent);
  const deleteEvent = useMutation(api.calendar.deleteEvent);
  const { setDay, open, today, clock } = usePortal();
  const router = useRouter();
  const [defaultValues] = useState(() => {
    if (entry)
      return {
        name: entry.title,
        day,
        start: eventStart(entry),
        end: eventEnd(entry) ?? "",
      };
    if (day === today && start <= clock) {
      const next = (Math.floor(minutes(clock) / 15) + 1) * 15;
      if (next >= 1440)
        return { name: "", day: addDays(day, 1), start: "00:00", end: "00:45" };
      return {
        name: "",
        day,
        start: timeAt(next),
        end: timeAt(Math.min(1439, next + 45)),
      };
    }
    return { name: "", day, start, end };
  });
  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: eventSchema(today, clock, entry ? defaultValues : undefined),
    },
    onSubmit: async ({ value }) => {
      try {
        const data = {
          title: value.name.trim(),
          startDate:
            entry && value.day === day && value.start === defaultValues.start
              ? entry.startDate
              : eventTimestamp(value.day, value.start),
          endDate: value.end ? eventTimestamp(value.day, value.end) : undefined,
        };
        if (entry) await updateEvent({ ...data, id: entry._id });
        else if (data.endDate !== undefined)
          await createEvent({ ...data, endDate: data.endDate });
        else return;
      } catch (error) {
        toast.error(
          error instanceof ConvexError
            ? error.data
            : "Nie udało się zapisać wydarzenia. Sprawdź datę i godziny.",
        );
        return;
      }
      setDay(value.day);
      open(null);
      if (value.day !== today) router.push("/calendar");
    },
  });
  const selectedDay = useStore(form.store, (state) => state.values.day);
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const minStart =
    selectedDay === today
      ? timeAt(Math.min(1439, minutes(clock) + 1))
      : undefined;
  return (
    <form
      className="flex flex-col gap-3.5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (form.state.isSubmitting) return;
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
              <PortalInput
                {...props}
                type="date"
                min={entry && day < today ? day : today}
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
                    min={name === "start" ? minStart : undefined}
                    required={
                      name === "start" || !entry || entry.endDate !== undefined
                    }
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
      <SubmitButton disabled={isSubmitting}>
        {isSubmitting
          ? "Zapisywanie…"
          : entry
            ? "Zapisz zmiany"
            : "Dodaj do kalendarza"}
      </SubmitButton>
      {entry?.visibility === "private" && (
        <Button
          variant="chip"
          type="button"

          onClick={async () => {
            try {
              await deleteEvent({ id: entry._id });
              open(null);
            } catch {
              toast.error("Nie udało się usunąć wydarzenia.");
            }
          }}
        >
          Usuń wydarzenie
        </Button>
      )}
    </form>
  );
}
