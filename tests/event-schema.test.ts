import { expect, test } from "vitest";
import { eventSchema } from "@/components/calendar/event-schema";

const schema = eventSchema("2027-03-01", "09:00");
const event = {
  name: "Egzamin",
  day: "2027-03-28",
  start: "02:30",
  end: "03:30",
};

test("a missing day produces only the date error", () => {
  const result = schema.safeParse({ ...event, day: "" });
  expect(result.error?.issues).toMatchObject([
    { path: ["day"], message: "Wybierz dzień." },
  ]);
});

test("the skipped hour in Warsaw is rejected only on the DST transition", () => {
  const result = schema.safeParse(event);
  expect(result.error?.issues).toMatchObject([
    { path: ["start"], message: expect.stringContaining("zmiany czasu") },
  ]);
  expect(schema.safeParse({ ...event, day: "2027-03-29" }).success).toBe(true);
});

test("an overnight event still explains how to split it", () => {
  const result = schema.safeParse({ ...event, start: "23:00", end: "01:00" });
  expect(result.error?.issues).toMatchObject([
    { path: ["end"], message: expect.stringContaining("przez północ") },
  ]);
});
