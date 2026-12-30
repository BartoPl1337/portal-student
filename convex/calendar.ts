import { ConvexError, v } from "convex/values";
import schema from "./schema";
import type { Id } from "./_generated/dataModel";
import {
  mutation,
  type MutationCtx,
  query,
  type QueryCtx,
} from "./_generated/server";
import { getCurrentUser } from "./helpers/auth";
import { getUserCourses, isParticipant } from "./helpers/courses";

// Limit for the user's own events and for each course.
const eventLimit = 100;
const maxReturnedEvents = 8192; // Convex array limit, across all sources.
const rangeArgs = { from: v.number(), to: v.number() };

async function loadCalendar(
  ctx: QueryCtx,
  { from, to }: { from: number; to: number },
) {
  const { user } = await getCurrentUser(ctx);
  if (
    !Number.isFinite(from) ||
    !Number.isFinite(to) ||
    to <= from ||
    // Six full weeks in the month view, plus the extra hour when DST ends.
    to - from > 43 * 86400000
  )
    throw new ConvexError("Nieprawidłowy zakres dat.");
  const { courses, truncated: coursesTruncated } = await getUserCourses(
    ctx,
    user._id,
  );
  const privateEvents = await ctx.db
    .query("calendarEvents")
    .withIndex("by_createdBy_visibility_startDate", (q) =>
      q
        .eq("createdBy", user._id)
        .eq("visibility", "private")
        .gte("startDate", from)
        .lt("startDate", to),
    )
    .take(eventLimit + 1);
  const courseEvents = await Promise.all(
    courses.map(({ _id: courseId }) =>
      ctx.db
        .query("calendarEvents")
        .withIndex("by_courseId_visibility_startDate", (q) =>
          q
            .eq("courseId", courseId)
            .eq("visibility", "course")
            .gte("startDate", from)
            .lt("startDate", to),
        )
        .take(eventLimit + 1),
    ),
  );
  const sources = [...courseEvents, privateEvents];
  const events = sources
    .flatMap((source) => source.slice(0, eventLimit))
    .sort((a, b) => a.startDate - b.startDate);
  return {
    events: events.slice(0, maxReturnedEvents),
    coursesTruncated,
    truncated:
      coursesTruncated ||
      events.length > maxReturnedEvents ||
      sources.some((source) => source.length > eventLimit),
  };
}

// Older clients subscribe to an array under this name.
export const getCalendar = query({
  args: rangeArgs,
  returns: v.array(schema.doc("calendarEvents")),
  handler: async (ctx, range) => (await loadCalendar(ctx, range)).events,
});

export const getCalendarRange = query({
  args: rangeArgs,
  returns: v.object({
    events: v.array(schema.doc("calendarEvents")),
    truncated: v.boolean(),
    coursesTruncated: v.boolean(),
  }),
  handler: loadCalendar,
});

const eventId = v.id("calendarEvents");

export const getEvent = query({
  args: { id: eventId },
  returns: v.union(schema.doc("calendarEvents"), v.null()),
  handler: async (ctx, { id }) => {
    const { user } = await getCurrentUser(ctx);
    const event = await ctx.db.get("calendarEvents", id);
    if (!event) return null;
    if (event.visibility === "private")
      return event.createdBy === user._id ? event : null;
    if (
      !event.courseId ||
      !(await isParticipant(ctx, event.courseId, user._id))
    )
      return null;
    return event;
  },
});

const times = { startDate: v.number(), endDate: v.number() };

function validateTimes(
  start: number,
  end: number | undefined,
  originalStart?: number,
) {
  if (
    !Number.isSafeInteger(start) ||
    Math.abs(start) > 8640000000000000 ||
    (end !== undefined &&
      (!Number.isSafeInteger(end) ||
        Math.abs(end) > 8640000000000000 ||
        end <= start ||
        end - start > 25 * 3600000))
  )
    throw new ConvexError("Nieprawidłowy czas wydarzenia.");

  if (start !== originalStart && start <= Date.now()) {
    throw new ConvexError("Wybierz przyszły termin rozpoczęcia.");
  }
}

function cleanTitle(value: string) {
  const title = value.trim();
  if (!title || title.length > 65)
    throw new ConvexError("Podaj nazwę do 65 znaków.");
  return title;
}

async function requireOwner(ctx: MutationCtx, id: Id<"calendarEvents">) {
  const { user } = await getCurrentUser(ctx);
  const event = await ctx.db.get("calendarEvents", id);
  if (event?.visibility !== "private" || event.createdBy !== user._id)
    throw new ConvexError("Brak dostępu do wydarzenia.");
  return event;
}

export const createEvent = mutation({
  args: { title: v.string(), ...times },
  returns: eventId,
  handler: async (ctx, { title, startDate, endDate }) => {
    const { user } = await getCurrentUser(ctx);
    validateTimes(startDate, endDate);
    const id = await ctx.db.insert("calendarEvents", {
      createdBy: user._id,
      title: cleanTitle(title),
      startDate,
      endDate,
      type: "other",
      visibility: "private",
      status: false,
    });
    await ctx.db.insert("eventParticipants", { eventId: id, userId: user._id });
    return id;
  },
});

export const updateEvent = mutation({
  args: {
    id: eventId,
    title: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, { id, title, startDate, endDate }) => {
    const event = await requireOwner(ctx, id);
    endDate ??= event.endDate;
    validateTimes(startDate, endDate, event.startDate);
    await ctx.db.patch("calendarEvents", id, {
      startDate,
      endDate,
      ...(title === undefined ? {} : { title: cleanTitle(title) }),
    });
    return null;
  },
});

export const deleteEvent = mutation({
  args: { id: eventId },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await requireOwner(ctx, id);
    const participants = await ctx.db
      .query("eventParticipants")
      .withIndex("by_eventId", (q) => q.eq("eventId", id))
      .take(101);
    if (participants.length > 100)
      throw new ConvexError("Zbyt wielu uczestników.");
    for (const row of participants)
      await ctx.db.delete("eventParticipants", row._id);
    await ctx.db.delete("calendarEvents", id);
    return null;
  },
});
