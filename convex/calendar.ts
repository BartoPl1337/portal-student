import { ConvexError, v } from "convex/values";
import schema from "./schema";
import type { Id } from "./_generated/dataModel";
import { mutation, type MutationCtx, query } from "./_generated/server";
import { getCurrentUser } from "./helpers/auth";
import { getUserParticipations } from "./helpers/courses";

// Limit for the user's own events and for each course.
const eventLimit = 100;

export const getCalendar = query({
  args: {
    from: v.number(),
    to: v.number(),
  },
  returns: v.object({
    events: v.array(schema.doc("calendarEvents")),
    truncated: v.boolean(),
  }),
  handler: async (ctx, { from, to }) => {
    const { user } = await getCurrentUser(ctx);
    if (
      !Number.isFinite(from) ||
      !Number.isFinite(to) ||
      to <= from ||
      // Six full weeks in the month view, plus the extra hour when DST ends.
      to - from > 43 * 86400000
    )
      throw new ConvexError("Nieprawidłowy zakres dat.");
    const participants = await getUserParticipations(ctx, user._id);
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
      Array.from(new Set(participants.map((p) => p.courseId)), (courseId) =>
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
    return {
      events: sources
        .flatMap((source) => source.slice(0, eventLimit))
        .sort((a, b) => a.startDate - b.startDate),
      truncated: sources.some((source) => source.length > eventLimit),
    };
  },
});

const eventId = v.id("calendarEvents");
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
