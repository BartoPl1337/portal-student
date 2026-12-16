import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import {
  canManageCourse,
  getAccessibleCourseIds,
  getAuthUserSummaryMap,
  requireCourseManager,
  requireCourseMember,
  requireOwner,
  requireProfile,
  sanitizeLegacyFileUrl,
} from "./lib/auth";
import { maxUploadBytes } from "../lib/file-limits";

const BATCH_SIZE = 100;

const courseMaterialValidator = v.object({
  _id: v.id("courseResources"),
  courseId: v.id("courses"),
  title: v.string(),
  description: v.string(),
  fileName: v.string(),
  mimeType: v.string(),
  sizeBytes: v.union(v.number(), v.null()),
  url: v.union(v.string(), v.null()),
  publishedAt: v.number(),
  isFavorite: v.boolean(),
  canDelete: v.boolean(),
});

const favoriteMaterialValidator = v.object({
  _id: v.id("courseResources"),
  courseId: v.id("courses"),
  courseName: v.string(),
  courseShortName: v.string(),
  instructor: v.string(),
  title: v.string(),
  description: v.string(),
  fileName: v.string(),
  url: v.union(v.string(), v.null()),
  publishedAt: v.number(),
  isFavorite: v.boolean(),
});

const personalFileValidator = v.object({
  _id: v.id("personalFiles"),
  fileName: v.string(),
  mimeType: v.string(),
  sizeBytes: v.number(),
  added: v.number(),
  url: v.string(),
});

// Starsze rekordy mogły wskazywać ten sam obiekt. Nie kasuj używanej kopii.
async function deleteIfUnreferenced(
  ctx: MutationCtx,
  storageId: Id<"_storage">,
) {
  const refs = await Promise.all([
    ctx.db
      .query("personalFiles")
      .withIndex("by_storageId", (q) => q.eq("storageId", storageId))
      .first(),
    ctx.db
      .query("courseResources")
      .withIndex("by_storageId", (q) => q.eq("storageId", storageId))
      .first(),
    ctx.db
      .query("userProfiles")
      .withIndex("by_avatarStorageId", (q) =>
        q.eq("avatarStorageId", storageId),
      )
      .first(),
  ]);
  if (!refs.some(Boolean)) await ctx.storage.delete(storageId);
}

export const uploadCourse = internalQuery({
  args: { courseId: v.string() },
  returns: v.id("courses"),
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("courses", args.courseId);
    if (!id) throw new ConvexError("Nieprawidłowy przedmiot.");
    await requireCourseManager(ctx, id);
    return id;
  },
});

export const resolveDownload = internalQuery({
  args: {
    kind: v.union(
      v.literal("personal"),
      v.literal("resource"),
      v.literal("avatar"),
    ),
    id: v.string(),
  },
  returns: v.union(
    v.null(),
    v.object({
      storageId: v.id("_storage"),
      fileName: v.string(),
      contentType: v.union(v.string(), v.null()),
    }),
  ),
  handler: async (ctx, { kind, id }) => {
    const { user, profile } = await requireProfile(ctx);
    if (kind === "avatar") {
      if (id !== "me" && id !== user._id) return null;
      if (!profile.avatarStorageId) return null;
      const meta = await ctx.db.system.get("_storage", profile.avatarStorageId);
      return {
        storageId: profile.avatarStorageId,
        fileName: "avatar",
        contentType: meta?.contentType ?? null,
      };
    }
    if (kind === "personal") {
      const fileId = ctx.db.normalizeId("personalFiles", id);
      const file = fileId && (await ctx.db.get(fileId));
      if (!file || file.userId !== user._id) return null;
      return {
        storageId: file.storageId,
        fileName: file.fileName,
        contentType: null,
      };
    }
    const resourceId = ctx.db.normalizeId("courseResources", id);
    const resource = resourceId && (await ctx.db.get(resourceId));
    if (!resource?.storageId) return null;
    await requireCourseMember(ctx, resource.courseId);
    return {
      storageId: resource.storageId,
      fileName: resource.fileName ?? resource.title,
      contentType: null,
    };
  },
});

export const listByCourse = query({
  args: {
    courseId: v.id("courses"),
  },
  returns: v.array(courseMaterialValidator),
  handler: async (ctx, args) => {
    const { user, role, course } = await requireCourseMember(
      ctx,
      args.courseId,
    );
    const manager = canManageCourse(course, user._id, role);
    const [resources, favorites] = await Promise.all([
      ctx.db
        .query("courseResources")
        .withIndex("by_courseId", (q) => q.eq("courseId", args.courseId))
        .order("desc")
        .take(100),
      ctx.db
        .query("favoriteResources")
        .withIndex("by_userId", (q) => q.eq("userId", user._id))
        .take(200),
    ]);
    const favoriteSet = new Set(favorites.map((row) => row.resourceId));

    return resources.map((resource) => ({
      _id: resource._id,
      courseId: resource.courseId,
      title: resource.title,
      description: resource.description,
      fileName: resource.fileName ?? resource.title,
      mimeType: resource.mimeType ?? "application/pdf",
      sizeBytes: resource.sizeBytes ?? null,
      url: resource.storageId
        ? `/api/files?resource=${resource._id}`
        : sanitizeLegacyFileUrl(resource.fileUrl),
      publishedAt: resource._creationTime,
      isFavorite: favoriteSet.has(resource._id),
      canDelete: manager,
    }));
  },
});

export const listFavorites = query({
  args: {},
  returns: v.array(favoriteMaterialValidator),
  handler: async (ctx) => {
    const { user, role } = await requireProfile(ctx);
    const accessibleCourses = await getAccessibleCourseIds(ctx, user._id, role);

    const favoriteRows = await ctx.db
      .query("favoriteResources")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);

    const resources = (
      await Promise.all(favoriteRows.map((row) => ctx.db.get(row.resourceId)))
    ).filter(
      (doc): doc is Doc<"courseResources"> =>
        doc !== null && accessibleCourses.has(doc.courseId),
    );

    const courseIds = new Set<Id<"courses">>(
      resources.map((resource) => resource.courseId),
    );
    const courses = await Promise.all(
      Array.from(courseIds).map((id) => ctx.db.get(id)),
    );
    const courseMap = new Map(
      courses
        .filter((course) => course !== null)
        .map((course) => [course._id, course]),
    );
    const teacherMap = await getAuthUserSummaryMap(
      ctx,
      Array.from(courseMap.values()).map((course) => course.teacherId),
    );

    return resources.map((resource) => {
      const course = courseMap.get(resource.courseId);
      return {
        _id: resource._id,
        courseId: resource.courseId,
        courseName: course?.name ?? "Przedmiot",
        courseShortName: course?.shortName ?? course?.name ?? "Przedmiot",
        instructor: course
          ? (teacherMap.get(course.teacherId)?.name ?? "Prowadzący")
          : "Prowadzący",
        title: resource.title,
        description: resource.description,
        fileName: resource.fileName ?? resource.title,
        url: resource.storageId
          ? `/api/files?resource=${resource._id}`
          : sanitizeLegacyFileUrl(resource.fileUrl),
        publishedAt: resource._creationTime,
        isFavorite: true,
      };
    });
  },
});

export const toggleFavorite = mutation({
  args: {
    resourceId: v.id("courseResources"),
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const resource = await ctx.db.get(args.resourceId);
    if (!resource) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono materiału.",
      });
    }
    const { user } = await requireCourseMember(ctx, resource.courseId);

    const existing = await ctx.db
      .query("favoriteResources")
      .withIndex("by_userId_and_resourceId", (q) =>
        q.eq("userId", user._id).eq("resourceId", args.resourceId),
      )
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      return false;
    }

    await ctx.db.insert("favoriteResources", {
      userId: user._id,
      resourceId: args.resourceId,
    });
    return true;
  },
});

export const createCourseResource = internalMutation({
  returns: v.id("courseResources"),
  args: {
    courseId: v.id("courses"),
    title: v.string(),
    description: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
  },
  handler: async (ctx, args) => {
    const { user, course } = await requireCourseManager(ctx, args.courseId);
    const title = args.title.trim();
    const description = args.description.trim();
    const fileName = args.fileName.trim();

    if (!title || title.length > 120) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Tytuł materiału musi mieć od 1 do 120 znaków.",
      });
    }

    const storageMeta = await ctx.db.system.get("_storage", args.storageId);
    if (!storageMeta) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono przesłanego pliku w magazynie.",
      });
    }
    if (storageMeta.size > maxUploadBytes) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Plik przekracza maksymalny rozmiar 25 MB.",
      });
    }

    const resourceId = await ctx.db.insert("courseResources", {
      courseId: args.courseId,
      uploadedBy: user._id,
      title,
      description: description || course.name,
      storageId: args.storageId,
      fileName: fileName || title,
      mimeType: storageMeta.contentType ?? "application/octet-stream",
      sizeBytes: storageMeta.size,
    });

    const content = `${course.shortName ?? course.name} · ${title}`;
    const href = `/courses?room=${course._id}`;
    const firstBatch = await ctx.db
      .query("courseParticipants")
      .withIndex("by_courseId", (q) => q.eq("courseId", args.courseId))
      .paginate({ numItems: BATCH_SIZE, cursor: null });

    for (const participant of firstBatch.page) {
      if (participant.userId === user._id) continue;
      await ctx.db.insert("notifications", {
        userId: participant.userId,
        type: "new_material",
        content,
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
          excludeUserId: user._id,
          type: "new_material",
          content,
          href,
          cursor: firstBatch.continueCursor,
        },
      );
    }

    return resourceId;
  },
});

export const deleteFavoriteResourcesBatch = internalMutation({
  args: {
    resourceId: v.id("courseResources"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const favorites = await ctx.db
      .query("favoriteResources")
      .withIndex("by_resourceId", (q) => q.eq("resourceId", args.resourceId))
      .take(BATCH_SIZE + 1);

    const batch = favorites.slice(0, BATCH_SIZE);
    for (const fav of batch) {
      await ctx.db.delete(fav._id);
    }

    if (favorites.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(
        0,
        internal.materials.deleteFavoriteResourcesBatch,
        { resourceId: args.resourceId },
      );
    }
    return null;
  },
});

export const deleteCourseResource = mutation({
  args: {
    resourceId: v.id("courseResources"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const resource = await ctx.db.get(args.resourceId);
    if (!resource) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono materiału.",
      });
    }
    await requireCourseManager(ctx, resource.courseId);

    const favorites = await ctx.db
      .query("favoriteResources")
      .withIndex("by_resourceId", (q) => q.eq("resourceId", args.resourceId))
      .take(BATCH_SIZE + 1);
    const batch = favorites.slice(0, BATCH_SIZE);
    for (const fav of batch) {
      await ctx.db.delete(fav._id);
    }
    if (favorites.length > BATCH_SIZE) {
      await ctx.scheduler.runAfter(
        0,
        internal.materials.deleteFavoriteResourcesBatch,
        { resourceId: args.resourceId },
      );
    }

    await ctx.db.delete(args.resourceId);
    if (resource.storageId) await deleteIfUnreferenced(ctx, resource.storageId);
    return null;
  },
});

export const listPersonalFiles = query({
  args: {},
  returns: v.array(personalFileValidator),
  handler: async (ctx) => {
    const { user } = await requireProfile(ctx);
    const files = await ctx.db
      .query("personalFiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);

    return files.map((file) => ({
      _id: file._id,
      fileName: file.fileName,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      added: file._creationTime,
      url: `/api/files?personal=${file._id}`,
    }));
  },
});

export const savePersonalFile = internalMutation({
  returns: v.id("personalFiles"),
  args: {
    storageId: v.id("_storage"),
    fileName: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireProfile(ctx);
    const fileName = args.fileName.trim();
    if (!fileName || fileName.length > 200) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Nieprawidłowa nazwa pliku.",
      });
    }

    const storageMeta = await ctx.db.system.get("_storage", args.storageId);
    if (!storageMeta) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "Nie znaleziono przesłanego pliku.",
      });
    }
    if (storageMeta.size > maxUploadBytes) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "Plik przekracza maksymalny rozmiar 25 MB.",
      });
    }

    return await ctx.db.insert("personalFiles", {
      userId: user._id,
      storageId: args.storageId,
      fileName,
      mimeType: storageMeta.contentType ?? "application/octet-stream",
      sizeBytes: storageMeta.size,
    });
  },
});

export const deletePersonalFile = mutation({
  args: {
    fileId: v.id("personalFiles"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { user, role } = await requireProfile(ctx);
    const file = requireOwner(
      await ctx.db.get(args.fileId),
      user._id,
      "userId",
      role,
      false,
    );
    await ctx.db.delete(args.fileId);
    await deleteIfUnreferenced(ctx, file.storageId);
    return null;
  },
});
