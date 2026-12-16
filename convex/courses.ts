import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  DEFAULT_GROUP,
  getAccessibleCourseIds,
  getAuthUserSummaryMap,
  getEffectiveRole,
  requireAuth,
  requireCourseManager,
  requireCourseMember,
  requireRole,
} from "./lib/auth";

export const listMyCourses = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    const role = await getEffectiveRole(ctx, user._id);
    const accessibleIds = await getAccessibleCourseIds(ctx, user._id, role);

    const courseDocs = (
      await Promise.all(Array.from(accessibleIds).map((id) => ctx.db.get(id)))
    ).filter((doc): doc is Doc<"courses"> => doc !== null);

    courseDocs.sort((a, b) => a.name.localeCompare(b.name, "pl-PL"));

    const teacherMap = await getAuthUserSummaryMap(
      ctx,
      courseDocs.map((course) => course.teacherId),
    );

    const [resourceLists, announcementLists] = await Promise.all([
      Promise.all(
        courseDocs.map((course) =>
          ctx.db
            .query("courseResources")
            .withIndex("by_courseId", (q) => q.eq("courseId", course._id))
            .order("desc")
            .take(5),
        ),
      ),
      Promise.all(
        courseDocs.map((course) =>
          ctx.db
            .query("courseAnnouncements")
            .withIndex("by_courseId", (q) => q.eq("courseId", course._id))
            .order("desc")
            .take(3),
        ),
      ),
    ]);

    const latestUpdates: Array<{
      id: string;
      title: string;
      publishedAt: number;
      courseId: string;
      courseShortName: string;
      href: string;
      pdf: boolean;
    }> = [];

    const courses = await Promise.all(
      courseDocs.map(async (course, index) => {
        const resources = resourceLists[index];
        const announcements = announcementLists[index];
        const shortName = course.shortName ?? course.name;
        const teacherName =
          teacherMap.get(course.teacherId)?.name ?? "Prowadzący";

        for (const announcement of announcements) {
          latestUpdates.push({
            id: `announcement:${announcement._id}`,
            title: announcement.title,
            publishedAt: announcement._creationTime,
            courseId: course._id,
            courseShortName: shortName,
            href: `/courses?room=${course._id}&tab=announcements`,
            pdf: false,
          });
        }

        for (const resource of resources) {
          const url = resource.storageId
            ? `/api/files?resource=${resource._id}`
            : (resource.fileUrl ?? null);
          if (url) {
            latestUpdates.push({
              id: `resource:${resource._id}`,
              title: resource.title,
              publishedAt: resource._creationTime,
              courseId: course._id,
              courseShortName: shortName,
              href: url,
              pdf: true,
            });
          }
        }

        return {
          _id: course._id,
          name: course.name,
          shortName,
          description: course.description,
          icon: course.icon ?? "book",
          tone: course.tone ?? "#42b9a2",
          group: course.group ?? DEFAULT_GROUP,
          instructor: teacherName,
          teacherId: course.teacherId,
          canManage: role === "admin" || course.teacherId === user._id,
          resourcesCount: resources.length,
          latestAnnouncementTitle: announcements[0]?.title ?? null,
        };
      }),
    );

    latestUpdates.sort((a, b) => b.publishedAt - a.publishedAt);

    return {
      courses,
      latestUpdates: latestUpdates.slice(0, 6),
      canCreateCourse: role === "teacher" || role === "admin",
    };
  },
});

export const getCourseDetails = query({
  args: {
    courseId: v.id("courses"),
  },
  handler: async (ctx, args) => {
    const { user, role, course } = await requireCourseMember(
      ctx,
      args.courseId,
    );

    const [
      resources,
      announcements,
      grades,
      upcomingEvents,
      participants,
      favoriteRows,
      readRows,
    ] = await Promise.all([
      ctx.db
        .query("courseResources")
        .withIndex("by_courseId", (q) => q.eq("courseId", course._id))
        .order("desc")
        .take(100),
      ctx.db
        .query("courseAnnouncements")
        .withIndex("by_courseId", (q) => q.eq("courseId", course._id))
        .order("desc")
        .take(50),
      ctx.db
        .query("grades")
        .withIndex("by_courseId_and_studentId", (q) =>
          q.eq("courseId", course._id).eq("studentId", user._id),
        )
        .order("desc")
        .take(50),
      ctx.db
        .query("calendarEvents")
        .withIndex("by_courseId_and_startDate", (q) =>
          q.eq("courseId", course._id),
        )
        .take(50),
      ctx.db
        .query("courseParticipants")
        .withIndex("by_courseId", (q) => q.eq("courseId", course._id))
        .take(200),
      ctx.db
        .query("favoriteResources")
        .withIndex("by_userId", (q) => q.eq("userId", user._id))
        .take(200),
      ctx.db
        .query("announcementReads")
        .withIndex("by_userId", (q) => q.eq("userId", user._id))
        .take(200),
    ]);

    const userIdsToResolve = [
      course.teacherId,
      ...announcements.map((a) => a.createdBy),
      ...participants.map((p) => p.userId),
    ];
    const userMap = await getAuthUserSummaryMap(ctx, userIdsToResolve);

    const favoriteIds = new Set(favoriteRows.map((row) => row.resourceId));
    const readIds = new Set(readRows.map((row) => row.announcementId));

    const resolvedResources = await Promise.all(
      resources.map(async (resource) => {
        const url = resource.storageId
          ? `/api/files?resource=${resource._id}`
          : (resource.fileUrl ?? null);
        return {
          _id: resource._id,
          title: resource.title,
          description: resource.description,
          fileName: resource.fileName ?? resource.title,
          mimeType: resource.mimeType ?? "application/pdf",
          sizeBytes: resource.sizeBytes ?? null,
          url,
          publishedAt: resource._creationTime,
          isFavorite: favoriteIds.has(resource._id),
          canDelete: role === "admin" || course.teacherId === user._id,
        };
      }),
    );

    const resolvedAnnouncements = announcements.map((announcement) => ({
      _id: announcement._id,
      title: announcement.title,
      content: announcement.content,
      author:
        announcement.authorLabel ??
        userMap.get(announcement.createdBy)?.name ??
        "Prowadzący",
      publishedAt: announcement._creationTime,
      linkedEventId: announcement.linkedEventId ?? null,
      isRead: readIds.has(announcement._id),
    }));

    return {
      _id: course._id,
      name: course.name,
      shortName: course.shortName ?? course.name,
      description: course.description,
      icon: course.icon ?? "book",
      tone: course.tone ?? "#42b9a2",
      group: course.group ?? DEFAULT_GROUP,
      instructor: userMap.get(course.teacherId)?.name ?? "Prowadzący",
      canManage: role === "admin" || course.teacherId === user._id,
      participantsCount: participants.length,
      participants:
        role === "admin" || course.teacherId === user._id
          ? participants.map((row) => ({
              userId: row.userId,
              name: userMap.get(row.userId)?.name ?? "Student",
              email: userMap.get(row.userId)?.email ?? "",
            }))
          : [],
      resources: resolvedResources,
      announcements: resolvedAnnouncements,
      grades: grades.map((grade) => ({
        _id: grade._id,
        title: grade.title,
        value: grade.value,
        comment: grade.comment ?? null,
        updatedAt: grade.updatedAt,
      })),
      events: upcomingEvents.map((ev) => ({
        _id: ev._id,
        title: ev.title,
        description: ev.description,
        location: ev.location ?? null,
        startDate: ev.startDate,
        endDate: ev.endDate,
        type: ev.type,
      })),
    };
  },
});

export const createCourse = mutation({
  args: {
    name: v.string(),
    shortName: v.optional(v.string()),
    description: v.string(),
    group: v.optional(v.string()),
    icon: v.optional(v.string()),
    tone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, ["teacher", "admin"]);
    const name = args.name.trim();
    const description = args.description.trim();
    if (!name || name.length > 100) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Nazwa przedmiotu musi mieć od 1 do 100 znaków.",
      });
    }
    if (!description || description.length > 600) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Opis przedmiotu musi mieć od 1 do 600 znaków.",
      });
    }

    const now = Date.now();
    const day = 86400000;
    return await ctx.db.insert("courses", {
      teacherId: user._id,
      name,
      shortName: args.shortName?.trim() || name.slice(0, 20),
      description,
      group: args.group?.trim() || DEFAULT_GROUP,
      icon: args.icon ?? "book",
      tone: args.tone ?? "#42b9a2",
      startDate: now,
      endDate: now + 120 * day,
      updatedAt: now,
    });
  },
});

export const enrollStudent = mutation({
  args: {
    courseId: v.id("courses"),
    studentId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireCourseManager(ctx, args.courseId);
    const existing = await ctx.db
      .query("courseParticipants")
      .withIndex("by_courseId_and_userId", (q) =>
        q.eq("courseId", args.courseId).eq("userId", args.studentId),
      )
      .first();
    if (existing) return existing._id;
    return await ctx.db.insert("courseParticipants", {
      courseId: args.courseId,
      userId: args.studentId,
    });
  },
});

export const unenrollStudent = mutation({
  args: {
    courseId: v.id("courses"),
    studentId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireCourseManager(ctx, args.courseId);
    const existing = await ctx.db
      .query("courseParticipants")
      .withIndex("by_courseId_and_userId", (q) =>
        q.eq("courseId", args.courseId).eq("userId", args.studentId),
      )
      .first();
    if (existing) {
      await ctx.db.delete(existing._id);
    }
    return null;
  },
});
