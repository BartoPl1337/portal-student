import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import {
  canManageCourse,
  getAccessibleCourseIds,
  getAuthUserSummaryMap,
  requireCourseManager,
  requireCourseMember,
  requireProfile,
  requireRole,
} from "./lib/auth";

const BATCH_SIZE = 100;

const feedAnnouncementValidator = v.object({
  _id: v.id("courseAnnouncements"),
  title: v.string(),
  content: v.string(),
  author: v.string(),
  courseId: v.union(v.id("courses"), v.null()),
  courseName: v.union(v.string(), v.null()),
  publishedAt: v.number(),
  isRead: v.boolean(),
  canDelete: v.boolean(),
});

const courseAnnouncementValidator = v.object({
  _id: v.id("courseAnnouncements"),
  title: v.string(),
  content: v.string(),
  author: v.string(),
  publishedAt: v.number(),
  isRead: v.boolean(),
  canDelete: v.boolean(),
});

export const listFeed = query({
  args: {
    limit: v.optional(v.number()),
  },
  returns: v.array(feedAnnouncementValidator),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const accessibleCourseIds = await getAccessibleCourseIds(
      ctx,
      user._id,
      role,
    );
    const limit = Math.min(Math.max(args.limit ?? 30, 1), 100);

    const [facultyAnnouncements, courseAnnouncementLists, readRows] =
      await Promise.all([
        ctx.db
          .query("courseAnnouncements")
          .withIndex("by_courseId", (q) => q.eq("courseId", undefined))
          .order("desc")
          .take(limit),
        Promise.all(
          Array.from(accessibleCourseIds).map((courseId) =>
            ctx.db
              .query("courseAnnouncements")
              .withIndex("by_courseId", (q) => q.eq("courseId", courseId))
              .order("desc")
              .take(15),
          ),
        ),
        ctx.db
          .query("announcementReads")
          .withIndex("by_userId", (q) => q.eq("userId", user._id))
          .take(200),
      ]);

    const combined: Doc<"courseAnnouncements">[] = [...facultyAnnouncements];
    for (const list of courseAnnouncementLists) {
      combined.push(...list);
    }
    combined.sort((a, b) => b._creationTime - a._creationTime);
    const top = combined.slice(0, limit);

    const courseIds = new Set(
      top.map((item) => item.courseId).filter((id) => id !== undefined),
    );
    const [courseDocs, authorMap] = await Promise.all([
      Promise.all(Array.from(courseIds).map((id) => ctx.db.get(id))),
      getAuthUserSummaryMap(
        ctx,
        top.map((item) => item.createdBy),
      ),
    ]);
    const courseMap = new Map(
      courseDocs
        .filter((course) => course !== null)
        .map((course) => [course._id, course]),
    );
    const readSet = new Set(readRows.map((row) => row.announcementId));

    return top.map((item) => {
      const course = item.courseId ? courseMap.get(item.courseId) ?? null : null;
      return {
        _id: item._id,
        title: item.title,
        content: item.content,
        author:
          item.authorLabel ??
          authorMap.get(item.createdBy)?.name ??
          "Dziekanat",
        courseId: item.courseId ?? null,
        courseName: course?.shortName ?? course?.name ?? null,
        publishedAt: item._creationTime,
        isRead: readSet.has(item._id),
        canDelete: course
          ? canManageCourse(course, user._id, role)
          : role === "admin",
      };
    });
  },
});

export const listByCourse = query({
  args: {
    courseId: v.id("courses"),
  },
  returns: v.array(courseAnnouncementValidator),
  handler: async (ctx, args) => {
    const { user, role, course } = await requireCourseMember(
      ctx,
      args.courseId,
    );
    const manager = canManageCourse(course, user._id, role);
    const [items, readRows] = await Promise.all([
      ctx.db
        .query("courseAnnouncements")
        .withIndex("by_courseId", (q) => q.eq("courseId", args.courseId))
        .order("desc")
        .take(50),
      ctx.db
        .query("announcementReads")
        .withIndex("by_userId", (q) => q.eq("userId", user._id))
        .take(200),
    ]);
    const authorMap = await getAuthUserSummaryMap(
      ctx,
      items.map((item) => item.createdBy),
    );
    const readSet = new Set(readRows.map((row) => row.announcementId));

    return items.map((item) => ({
      _id: item._id,
      title: item.title,
      content: item.content,
      author:
        item.authorLabel ??
        authorMap.get(item.createdBy)?.name ??
        "Prowadzący",
      publishedAt: item._creationTime,
      isRead: readSet.has(item._id),
      canDelete: manager,
    }));
  },
});

export const create = mutation({
  args: {
    courseId: v.optional(v.id("courses")),
    title: v.string(),
    content: v.string(),
    linkedEventId: v.optional(v.id("calendarEvents")),
  },
  returns: v.id("courseAnnouncements"),
  handler: async (ctx, args) => {
    const title = args.title.trim();
    const content = args.content.trim();
    if (!title || title.length > 140) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Tytuł ogłoszenia musi mieć od 1 do 140 znaków.",
      });
    }
    if (!content || content.length > 3000) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Treść ogłoszenia musi mieć od 1 do 3000 znaków.",
      });
    }

    let creatorId: string;
    let creatorName: string;
    let courseShortName: string | null = null;

    if (args.courseId) {
      const { user, course } = await requireCourseManager(ctx, args.courseId);
      creatorId = user._id;
      creatorName = user.name;
      courseShortName = course.shortName ?? course.name;
    } else {
      const { user } = await requireRole(ctx, ["admin"]);
      creatorId = user._id;
      creatorName = user.name;
    }

    if (args.linkedEventId) {
      if (!args.courseId) {
        throw new ConvexError({
          code: "INVALID_ARGUMENT",
          message:
            "Ogłoszenie ogólnouczelniane nie może być powiązane z wydarzeniem kursu ani prywatnym.",
        });
      }
      const linkedEvent = await ctx.db.get(args.linkedEventId);
      if (!linkedEvent) {
        throw new ConvexError({
          code: "NOT_FOUND",
          message: "Nie znaleziono powiązanego wydarzenia.",
        });
      }
      if (linkedEvent.courseId !== args.courseId) {
        throw new ConvexError({
          code: "FORBIDDEN",
          message:
            "Powiązane wydarzenie musi należeć do tego samego przedmiotu.",
        });
      }
    }

    // Nadawca jest wyznaczany wyłącznie po stronie serwera z uwierzytelnionego konta.
    const announcementId = await ctx.db.insert("courseAnnouncements", {
      courseId: args.courseId,
      createdBy: creatorId,
      authorLabel: args.courseId ? undefined : creatorName,
      title,
      content,
      linkedEventId: args.linkedEventId,
    });

    if (args.courseId) {
      const notificationContent = `${courseShortName} · ${title}`;
      const href = `/courses?room=${args.courseId}&tab=announcements`;
      const firstBatch = await ctx.db
        .query("courseParticipants")
        .withIndex("by_courseId", (q) => q.eq("courseId", args.courseId!))
        .paginate({ numItems: BATCH_SIZE, cursor: null });

      for (const participant of firstBatch.page) {
        if (participant.userId === creatorId) continue;
        await ctx.db.insert("notifications", {
          userId: participant.userId,
          type: "new_announcement",
          content: notificationContent,
          href,
          isRead: false,
        });
      }

      if (!firstBatch.isDone) {
        await ctx.scheduler.runAfter(
          0,
          internal.notifications.notifyCourseParticipantsBatch,
          {
            courseId: args.courseId,
            excludeUserId: creatorId,
            type: "new_announcement",
            content: notificationContent,
            href,
            cursor: firstBatch.continueCursor,
          },
        );
      }
    }

    return announcementId;
  },
});

export const deleteReadsBatch = internalMutation({
  args: {
    announcementId: v.id("courseAnnouncements"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const reads = await ctx.db
      .query("announcementReads")
      .withIndex("by_announcementId", (q) =>
        q.eq("announcementId", args.announcementId),
      )
      .take(BATCH_SIZE + 1);

    const batch = reads.slice(0, BATCH_SIZE);
    for (const row of batch) {
      await ctx.db.delete(row._id);
    }

    if (reads.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(0, internal.announcements.deleteReadsBatch, {
        announcementId: args.announcementId,
      });
    }
    return null;
  },
});

export const remove = mutation({
  args: {
    announcementId: v.id("courseAnnouncements"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const announcement = await ctx.db.get(args.announcementId);
    if (!announcement) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono ogłoszenia.",
      });
    }

    if (announcement.courseId) {
      await requireCourseManager(ctx, announcement.courseId);
    } else {
      await requireRole(ctx, ["admin"]);
    }

    const reads = await ctx.db
      .query("announcementReads")
      .withIndex("by_announcementId", (q) =>
        q.eq("announcementId", args.announcementId),
      )
      .take(BATCH_SIZE + 1);
    const batch = reads.slice(0, BATCH_SIZE);
    for (const row of batch) {
      await ctx.db.delete(row._id);
    }
    if (reads.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(0, internal.announcements.deleteReadsBatch, {
        announcementId: args.announcementId,
      });
    }

    await ctx.db.delete(args.announcementId);
    return null;
  },
});

export const markAsRead = mutation({
  args: {
    announcementId: v.id("courseAnnouncements"),
  },
  returns: v.id("announcementReads"),
  handler: async (ctx, args) => {
    const announcement = await ctx.db.get(args.announcementId);
    if (!announcement) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono ogłoszenia.",
      });
    }

    const user = announcement.courseId
      ? (await requireCourseMember(ctx, announcement.courseId)).user
      : (await requireProfile(ctx)).user;

    const existing = await ctx.db
      .query("announcementReads")
      .withIndex("by_userId_and_announcementId", (q) =>
        q.eq("userId", user._id).eq("announcementId", args.announcementId),
      )
      .first();

    if (existing) return existing._id;

    return await ctx.db.insert("announcementReads", {
      userId: user._id,
      announcementId: args.announcementId,
      readAt: Date.now(),
    });
  },
});
