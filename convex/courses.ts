import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  canManageCourse,
  getAccessibleCourseIds,
  getAuthUserById,
  getAuthUserSummaryMap,
  getProfileByUserId,
  requireCourseManager,
  requireCourseMember,
  requireProfile,
  requireRole,
  sanitizeLegacyFileUrl,
} from "./lib/auth";

const eventTypeValidator = v.union(
  v.literal("lecture"),
  v.literal("assignment"),
  v.literal("exam"),
  v.literal("other"),
);

const courseSummaryValidator = v.object({
  _id: v.id("courses"),
  name: v.string(),
  shortName: v.string(),
  description: v.string(),
  icon: v.string(),
  tone: v.string(),
  group: v.union(v.string(), v.null()),
  instructor: v.string(),
  teacherId: v.string(),
  canManage: v.boolean(),
  resourcesCount: v.number(),
  latestAnnouncementTitle: v.union(v.string(), v.null()),
});

const latestUpdateValidator = v.object({
  id: v.string(),
  title: v.string(),
  publishedAt: v.number(),
  courseId: v.id("courses"),
  courseShortName: v.string(),
  href: v.string(),
  pdf: v.boolean(),
});

const participantSummaryValidator = v.object({
  userId: v.string(),
  name: v.string(),
  email: v.string(),
});

const enrollableStudentValidator = v.object({
  userId: v.string(),
  name: v.string(),
  email: v.string(),
  faculty: v.string(),
  group: v.union(v.string(), v.null()),
  isEnrolled: v.boolean(),
});

export const listMyCourses = query({
  args: {},
  returns: v.object({
    courses: v.array(courseSummaryValidator),
    latestUpdates: v.array(latestUpdateValidator),
    canCreateCourse: v.boolean(),
  }),
  handler: async (ctx) => {
    const { user, role } = await requireProfile(ctx);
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
      courseId: Doc<"courses">["_id"];
      courseShortName: string;
      href: string;
      pdf: boolean;
    }> = [];

    const courses = courseDocs.map((course, index) => {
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
          : sanitizeLegacyFileUrl(resource.fileUrl);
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
        group: course.group ?? null,
        instructor: teacherName,
        teacherId: course.teacherId,
        canManage: canManageCourse(course, user._id, role),
        resourcesCount: resources.length,
        latestAnnouncementTitle: announcements[0]?.title ?? null,
      };
    });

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
  returns: v.object({
    _id: v.id("courses"),
    name: v.string(),
    shortName: v.string(),
    description: v.string(),
    icon: v.string(),
    tone: v.string(),
    group: v.union(v.string(), v.null()),
    instructor: v.string(),
    teacherId: v.string(),
    canManage: v.boolean(),
    participantsCount: v.number(),
    participants: v.array(participantSummaryValidator),
    resources: v.array(
      v.object({
        _id: v.id("courseResources"),
        title: v.string(),
        description: v.string(),
        fileName: v.string(),
        mimeType: v.string(),
        sizeBytes: v.union(v.number(), v.null()),
        url: v.union(v.string(), v.null()),
        publishedAt: v.number(),
        isFavorite: v.boolean(),
        canDelete: v.boolean(),
      }),
    ),
    announcements: v.array(
      v.object({
        _id: v.id("courseAnnouncements"),
        title: v.string(),
        content: v.string(),
        author: v.string(),
        publishedAt: v.number(),
        linkedEventId: v.union(v.id("calendarEvents"), v.null()),
        isRead: v.boolean(),
      }),
    ),
    grades: v.array(
      v.object({
        _id: v.id("grades"),
        title: v.string(),
        value: v.string(),
        comment: v.union(v.string(), v.null()),
        updatedAt: v.number(),
      }),
    ),
    events: v.array(
      v.object({
        _id: v.id("calendarEvents"),
        title: v.string(),
        description: v.string(),
        location: v.union(v.string(), v.null()),
        startDate: v.number(),
        endDate: v.number(),
        type: eventTypeValidator,
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const { user, role, course } = await requireCourseMember(
      ctx,
      args.courseId,
    );
    const manager = canManageCourse(course, user._id, role);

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
        .take(200),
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
      ...(manager ? participants.map((p) => p.userId) : []),
    ];
    const userMap = await getAuthUserSummaryMap(ctx, userIdsToResolve);

    const favoriteIds = new Set(favoriteRows.map((row) => row.resourceId));
    const readIds = new Set(readRows.map((row) => row.announcementId));

    const resolvedResources = resources.map((resource) => {
      const url = resource.storageId
        ? `/api/files?resource=${resource._id}`
        : sanitizeLegacyFileUrl(resource.fileUrl);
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
        canDelete: manager,
      };
    });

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
      group: course.group ?? null,
      instructor: userMap.get(course.teacherId)?.name ?? "Prowadzący",
      teacherId: course.teacherId,
      canManage: manager,
      participantsCount: participants.length,
      participants: manager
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

export const listCourseParticipants = query({
  args: {
    courseId: v.id("courses"),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(participantSummaryValidator),
  handler: async (ctx, args) => {
    await requireCourseManager(ctx, args.courseId);
    const pageResult = await ctx.db
      .query("courseParticipants")
      .withIndex("by_courseId", (q) => q.eq("courseId", args.courseId))
      .paginate(args.paginationOpts);

    const userMap = await getAuthUserSummaryMap(
      ctx,
      pageResult.page.map((row) => row.userId),
    );

    return {
      ...pageResult,
      page: pageResult.page.map((row) => ({
        userId: row.userId,
        name: userMap.get(row.userId)?.name ?? "Student",
        email: userMap.get(row.userId)?.email ?? "",
      })),
    };
  },
});

export const listEnrollableStudents = query({
  args: {
    courseId: v.id("courses"),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(enrollableStudentValidator),
  handler: async (ctx, args) => {
    await requireCourseManager(ctx, args.courseId);
    const pageResult = await ctx.db
      .query("userProfiles")
      .withIndex("by_role", (q) => q.eq("role", "student"))
      .paginate(args.paginationOpts);

    const [userMap, enrollments] = await Promise.all([
      getAuthUserSummaryMap(
        ctx,
        pageResult.page.map((profile) => profile.userId),
      ),
      Promise.all(
        pageResult.page.map((profile) =>
          ctx.db
            .query("courseParticipants")
            .withIndex("by_courseId_and_userId", (q) =>
              q.eq("courseId", args.courseId).eq("userId", profile.userId),
            )
            .first(),
        ),
      ),
    ]);

    return {
      ...pageResult,
      page: pageResult.page.map((profile, index) => ({
        userId: profile.userId,
        name: userMap.get(profile.userId)?.name ?? "Student",
        email: userMap.get(profile.userId)?.email ?? "",
        faculty: profile.faculty,
        group: profile.group ?? null,
        isEnrolled: Boolean(enrollments[index]),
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
  returns: v.id("courses"),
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
      group: args.group?.trim() || undefined,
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
  returns: v.id("courseParticipants"),
  handler: async (ctx, args) => {
    const { course } = await requireCourseManager(ctx, args.courseId);

    const [authUser, studentProfile] = await Promise.all([
      getAuthUserById(ctx, args.studentId),
      getProfileByUserId(ctx, args.studentId),
    ]);
    if (!authUser) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono konta wybranego studenta.",
      });
    }
    if (!studentProfile) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Wybrany użytkownik nie posiada aktywnego profilu.",
      });
    }
    if (studentProfile.role !== "student") {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Na przedmiot można zapisać wyłącznie użytkownika z rolą studenta.",
      });
    }
    if (args.studentId === course.teacherId) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Prowadzący przedmiotu nie może być zapisany jako student.",
      });
    }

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
  returns: v.null(),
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

export const reassignTeacher = mutation({
  args: {
    courseId: v.id("courses"),
    teacherId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireRole(ctx, ["admin"]);
    const course = await ctx.db.get(args.courseId);
    if (!course) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono przedmiotu.",
      });
    }
    const [authUser, teacherProfile] = await Promise.all([
      getAuthUserById(ctx, args.teacherId),
      getProfileByUserId(ctx, args.teacherId),
    ]);
    if (!authUser || !teacherProfile) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono konta lub profilu wybranego prowadzącego.",
      });
    }
    if (
      teacherProfile.role !== "teacher" &&
      teacherProfile.role !== "admin"
    ) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message:
          "Prowadzącym przedmiotu może być wyłącznie użytkownik z rolą prowadzącego lub administratora.",
      });
    }
    await ctx.db.patch(args.courseId, {
      teacherId: args.teacherId,
      updatedAt: Date.now(),
    });
    return null;
  },
});
