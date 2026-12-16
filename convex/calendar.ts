import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import {
  canManageCourse,
  getAccessibleCourseIds,
  requireCourseManager,
  requireProfile,
  type AuthCtx,
  type UserRole,
} from "./lib/auth";

const BATCH_SIZE = 100;

const eventTypeValidator = v.union(
  v.literal("lecture"),
  v.literal("assignment"),
  v.literal("exam"),
  v.literal("other"),
);

const calendarEventItemValidator = v.object({
  _id: v.id("calendarEvents"),
  title: v.string(),
  description: v.string(),
  location: v.union(v.string(), v.null()),
  startDate: v.number(),
  endDate: v.number(),
  type: eventTypeValidator,
  courseId: v.union(v.id("courses"), v.null()),
  courseName: v.union(v.string(), v.null()),
  courseShortName: v.union(v.string(), v.null()),
  courseTone: v.union(v.string(), v.null()),
  isPersonal: v.boolean(),
  canEdit: v.boolean(),
  linkedEventIds: v.array(v.id("calendarEvents")),
});

function validateEventPayload(args: {
  title: string;
  description: string;
  location?: string;
  startDate: number;
  endDate: number;
}) {
  const title = args.title.trim();
  const description = args.description.trim();
  const location = args.location?.trim() || undefined;
  if (!title || title.length > 100) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Tytuł wydarzenia musi mieć od 1 do 100 znaków.",
    });
  }
  if (description.length > 1000) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Opis może mieć najwyżej 1000 znaków.",
    });
  }
  if (location && location.length > 120) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Lokalizacja może mieć najwyżej 120 znaków.",
    });
  }
  if (args.endDate <= args.startDate) {
    throw new ConvexError({
      code: "INVALID_ARGUMENT",
      message: "Czas zakończenia musi być późniejszy niż rozpoczęcia.",
    });
  }
  return { title, description, location };
}

async function canReadEvent(
  ctx: AuthCtx,
  event: Doc<"calendarEvents">,
  userId: string,
  role: UserRole,
  accessibleCourseIds: Set<Id<"courses">>,
): Promise<boolean> {
  if (role === "admin") return true;
  if (event.courseId) {
    return accessibleCourseIds.has(event.courseId);
  }
  if (event.createdBy === userId) return true;
  const participation = await ctx.db
    .query("eventParticipants")
    .withIndex("by_userId_and_eventId", (q) =>
      q.eq("userId", userId).eq("eventId", event._id),
    )
    .first();
  return Boolean(participation);
}

export const listRange = query({
  args: {
    fromMs: v.number(),
    toMs: v.number(),
  },
  returns: v.array(calendarEventItemValidator),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const accessibleCourseIds = await getAccessibleCourseIds(
      ctx,
      user._id,
      role,
    );

    const eventsById = new Map<Id<"calendarEvents">, Doc<"calendarEvents">>();

    // 1. Własne wydarzenia utworzone przez użytkownika w zadanym przedziale
    const ownEvents = await ctx.db
      .query("calendarEvents")
      .withIndex("by_createdBy_and_startDate", (q) =>
        q
          .eq("createdBy", user._id)
          .gte("startDate", args.fromMs)
          .lte("startDate", args.toMs),
      )
      .take(250);
    for (const ev of ownEvents) {
      if (ev.courseId && !accessibleCourseIds.has(ev.courseId)) continue;
      eventsById.set(ev._id, ev);
    }

    // 2. Wydarzenia przypisane do kursów, w których użytkownik uczestniczy
    const courseEventLists = await Promise.all(
      Array.from(accessibleCourseIds).map((courseId) =>
        ctx.db
          .query("calendarEvents")
          .withIndex("by_courseId_and_startDate", (q) =>
            q
              .eq("courseId", courseId)
              .gte("startDate", args.fromMs)
              .lte("startDate", args.toMs),
          )
          .take(100),
      ),
    );
    for (const list of courseEventLists) {
      for (const ev of list) eventsById.set(ev._id, ev);
    }

    // 3. Wydarzenia, do których użytkownik jest zapisany bezpośrednio (eventParticipants)
    const participations = await ctx.db
      .query("eventParticipants")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .take(250);
    const participantEvents = await Promise.all(
      participations.map((row) => ctx.db.get(row.eventId)),
    );
    for (const ev of participantEvents) {
      if (
        ev &&
        ev.startDate >= args.fromMs &&
        ev.startDate <= args.toMs &&
        (!ev.courseId || accessibleCourseIds.has(ev.courseId)) &&
        !eventsById.has(ev._id)
      ) {
        eventsById.set(ev._id, ev);
      }
    }

    // Dociągnij nazwy i kolory kursów do wyświetlenia w kalendarzu
    const courseIds = new Set<Id<"courses">>();
    for (const ev of eventsById.values()) {
      if (ev.courseId) courseIds.add(ev.courseId);
    }
    const courseDocs = await Promise.all(
      Array.from(courseIds).map((id) => ctx.db.get(id)),
    );
    const courseMap = new Map<Id<"courses">, Doc<"courses">>();
    for (const course of courseDocs) {
      if (course) courseMap.set(course._id, course);
    }

    return Array.from(eventsById.values())
      .sort((a, b) => a.startDate - b.startDate)
      .map((ev) => {
        const course = ev.courseId ? courseMap.get(ev.courseId) ?? null : null;
        const canEdit = ev.courseId
          ? course
            ? canManageCourse(course, user._id, role)
            : role === "admin"
          : role === "admin" || ev.createdBy === user._id;
        return {
          _id: ev._id,
          title: ev.title,
          description: ev.description,
          location: ev.location ?? null,
          startDate: ev.startDate,
          endDate: ev.endDate,
          type: ev.type,
          courseId: ev.courseId ?? null,
          courseName: course?.name ?? null,
          courseShortName: course?.shortName ?? course?.name ?? null,
          courseTone: course?.tone ?? null,
          isPersonal: !ev.courseId && ev.createdBy === user._id,
          canEdit,
          linkedEventIds: ev.linkedEventIds ?? [],
        };
      });
  },
});

export const createPersonalEvent = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    location: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.number(),
    type: v.optional(eventTypeValidator),
  },
  returns: v.id("calendarEvents"),
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
    const { title, description, location } = validateEventPayload({
      title: args.title,
      description: args.description ?? "Własne wydarzenie",
      location: args.location,
      startDate: args.startDate,
      endDate: args.endDate,
    });

    const eventId = await ctx.db.insert("calendarEvents", {
      createdBy: user._id,
      title,
      description,
      location,
      startDate: args.startDate,
      endDate: args.endDate,
      type: args.type ?? "other",
      linkedEventIds: [],
    });
    await ctx.db.insert("eventParticipants", {
      userId: user._id,
      eventId,
    });
    return eventId;
  },
});

export const createCourseEvent = mutation({
  args: {
    courseId: v.id("courses"),
    title: v.string(),
    description: v.string(),
    location: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.number(),
    type: eventTypeValidator,
  },
  returns: v.id("calendarEvents"),
  handler: async (ctx, args) => {
    const { user } = await requireCourseManager(ctx, args.courseId);
    const { title, description, location } = validateEventPayload(args);

    const eventId = await ctx.db.insert("calendarEvents", {
      createdBy: user._id,
      courseId: args.courseId,
      title,
      description,
      location,
      startDate: args.startDate,
      endDate: args.endDate,
      type: args.type,
      linkedEventIds: [],
    });
    await ctx.db.insert("eventParticipants", {
      userId: user._id,
      eventId,
    });
    return eventId;
  },
});

export const updateEvent = mutation({
  args: {
    eventId: v.id("calendarEvents"),
    title: v.string(),
    description: v.optional(v.string()),
    location: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.number(),
    type: v.optional(eventTypeValidator),
  },
  returns: v.id("calendarEvents"),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const existing = await ctx.db.get(args.eventId);
    if (!existing) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono wydarzenia.",
      });
    }

    if (existing.courseId) {
      await requireCourseManager(ctx, existing.courseId);
    } else if (existing.createdBy !== user._id && role !== "admin") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Nie możesz edytować cudzego wydarzenia.",
      });
    }

    const { title, description, location } = validateEventPayload({
      title: args.title,
      description: args.description ?? existing.description,
      location: args.location ?? existing.location,
      startDate: args.startDate,
      endDate: args.endDate,
    });

    await ctx.db.patch(args.eventId, {
      title,
      description,
      location,
      startDate: args.startDate,
      endDate: args.endDate,
      type: args.type ?? existing.type,
    });
    return args.eventId;
  },
});

export const deleteEventParticipantsBatch = internalMutation({
  args: {
    eventId: v.id("calendarEvents"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const participants = await ctx.db
      .query("eventParticipants")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .take(BATCH_SIZE + 1);
    const batch = participants.slice(0, BATCH_SIZE);
    for (const row of batch) {
      await ctx.db.delete(row._id);
    }
    if (participants.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(
        0,
        internal.calendar.deleteEventParticipantsBatch,
        { eventId: args.eventId },
      );
    }
    return null;
  },
});

export const deleteEvent = mutation({
  args: {
    eventId: v.id("calendarEvents"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const existing = await ctx.db.get(args.eventId);
    if (!existing) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono wydarzenia.",
      });
    }

    if (existing.courseId) {
      await requireCourseManager(ctx, existing.courseId);
    } else if (existing.createdBy !== user._id && role !== "admin") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Nie możesz usunąć cudzego wydarzenia.",
      });
    }

    const participants = await ctx.db
      .query("eventParticipants")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .take(BATCH_SIZE + 1);
    const batch = participants.slice(0, BATCH_SIZE);
    for (const row of batch) {
      await ctx.db.delete(row._id);
    }
    if (participants.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(
        0,
        internal.calendar.deleteEventParticipantsBatch,
        { eventId: args.eventId },
      );
    }
    await ctx.db.delete(args.eventId);
    return null;
  },
});

export const linkEvents = mutation({
  args: {
    eventId: v.id("calendarEvents"),
    linkedEventIds: v.array(v.id("calendarEvents")),
  },
  returns: v.array(v.id("calendarEvents")),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const accessibleCourseIds = await getAccessibleCourseIds(
      ctx,
      user._id,
      role,
    );
    const existing = await ctx.db.get(args.eventId);
    if (!existing) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono wydarzenia.",
      });
    }

    if (existing.courseId) {
      await requireCourseManager(ctx, existing.courseId);
    } else if (existing.createdBy !== user._id && role !== "admin") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Brak uprawnień do modyfikacji powiązań tego wydarzenia.",
      });
    }

    const uniqueTargets = Array.from(new Set(args.linkedEventIds)).filter(
      (id) => id !== args.eventId,
    );
    for (const targetId of uniqueTargets) {
      const target = await ctx.db.get(targetId);
      if (
        !target ||
        !(await canReadEvent(ctx, target, user._id, role, accessibleCourseIds))
      ) {
        throw new ConvexError({
          code: "FORBIDDEN",
          message: "Nie możesz podpiąć wydarzenia, do którego nie masz dostępu.",
        });
      }
    }

    await ctx.db.patch(args.eventId, { linkedEventIds: uniqueTargets });
    return uniqueTargets;
  },
});
