import type { api } from "@/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type CalendarEvent = FunctionReturnType<
  typeof api.calendar.getCalendarRange
>["events"][number];
