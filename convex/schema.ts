import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// _id i _creationTime są generowane automatycznie przez Convex.

export default defineSchema({
  userProfiles: defineTable({
    userId: v.string(), // Better Auth user ID
    role: v.union(
      v.literal("student"),
      v.literal("teacher"),
      v.literal("admin"),
    ),
    dateOfBirth: v.optional(v.number()),
    faculty: v.string(),
    group: v.optional(v.string()),
    studyYear: v.optional(v.number()),
    avatarStorageId: v.optional(v.id("_storage")),
  })
    .index("by_userId", ["userId"])
    .index("by_avatarStorageId", ["avatarStorageId"])
    .index("by_role", ["role"]),

  conversations: defineTable({
    title: v.optional(v.string()),
    directKey: v.optional(v.string()),
    lastMessageAt: v.optional(v.number()),
    lastMessagePreview: v.optional(v.string()),
  })
    .index("by_lastMessageAt", ["lastMessageAt"])
    .index("by_directKey", ["directKey"]),

  conversationMembers: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(), // Better Auth user ID
    lastReadAt: v.optional(v.number()),
    lastMessageAt: v.optional(v.number()),
  })
    .index("by_conversationId", ["conversationId"])
    .index("by_userId", ["userId"])
    .index("by_userId_and_lastMessageAt", ["userId", "lastMessageAt"])
    .index("by_conversationId_and_userId", ["conversationId", "userId"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(), // Better Auth user ID
    content: v.string(),
  }).index("by_conversationId", ["conversationId"]),

  notifications: defineTable({
    userId: v.string(), // Better Auth user ID
    type: v.union(
      v.literal("new_message"),
      v.literal("forum_reply"),
      v.literal("new_material"),
      v.literal("new_announcement"),
      v.literal("new_grade"),
    ),
    content: v.string(),
    isRead: v.boolean(),
    href: v.optional(v.string()),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_and_isRead", ["userId", "isRead"]),

  courseResources: defineTable({
    courseId: v.id("courses"),
    uploadedBy: v.string(), // Better Auth user ID
    title: v.string(),
    description: v.string(),
    fileUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    mimeType: v.optional(v.string()),
    sizeBytes: v.optional(v.number()),
  })
    .index("by_courseId", ["courseId"])
    .index("by_storageId", ["storageId"])
    .index("by_uploadedBy", ["uploadedBy"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["courseId"],
    }),

  personalFiles: defineTable({
    userId: v.string(), // Better Auth user ID
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
    sizeBytes: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_storageId", ["storageId"]),

  favoriteResources: defineTable({
    userId: v.string(), // Better Auth user ID
    resourceId: v.id("courseResources"),
  })
    .index("by_userId", ["userId"])
    .index("by_resourceId", ["resourceId"])
    .index("by_userId_and_resourceId", ["userId", "resourceId"]),

  courses: defineTable({
    isDemo: v.optional(v.boolean()),
    teacherId: v.string(), // Better Auth user ID
    name: v.string(),
    shortName: v.optional(v.string()),
    description: v.string(),
    tone: v.optional(v.string()),
    icon: v.optional(v.string()),
    group: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.number(),
    updatedAt: v.number(),
  })
    .index("by_isDemo", ["isDemo"])
    .index("by_teacherId", ["teacherId"])
    .searchIndex("search_name", {
      searchField: "name",
    }),

  courseAnnouncements: defineTable({
    courseId: v.optional(v.id("courses")),
    createdBy: v.string(), // Better Auth user ID
    authorLabel: v.optional(v.string()),
    title: v.string(),
    content: v.string(),
    linkedEventId: v.optional(v.id("calendarEvents")),
  })
    .index("by_courseId", ["courseId"])
    .index("by_createdBy", ["createdBy"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["courseId"],
    }),

  announcementReads: defineTable({
    userId: v.string(), // Better Auth user ID
    announcementId: v.id("courseAnnouncements"),
    readAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_announcementId", ["announcementId"])
    .index("by_userId_and_announcementId", ["userId", "announcementId"]),

  courseParticipants: defineTable({
    courseId: v.id("courses"),
    userId: v.string(), // Better Auth user ID
  })
    .index("by_courseId", ["courseId"])
    .index("by_userId", ["userId"])
    .index("by_courseId_and_userId", ["courseId", "userId"]),

  grades: defineTable({
    courseId: v.id("courses"),
    studentId: v.string(), // Better Auth user ID
    gradedBy: v.string(), // Better Auth user ID
    title: v.string(),
    value: v.string(),
    comment: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_courseId", ["courseId"])
    .index("by_studentId", ["studentId"])
    .index("by_courseId_and_studentId", ["courseId", "studentId"])
    .index("by_courseId_and_studentId_and_title", [
      "courseId",
      "studentId",
      "title",
    ]),

  forumPosts: defineTable({
    userId: v.string(), // Better Auth user ID
    courseId: v.optional(v.id("courses")),
    parentPostId: v.optional(v.id("forumPosts")),
    title: v.string(),
    content: v.string(),
    tags: v.array(v.string()),
    replyCount: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_parentPostId", ["parentPostId"])
    .index("by_courseId_and_parentPostId", ["courseId", "parentPostId"])
    .index("by_userId", ["userId"])
    .index("by_courseId", ["courseId"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["courseId", "parentPostId"],
    }),

  calendarEvents: defineTable({
    createdBy: v.string(), // Better Auth user ID
    courseId: v.optional(v.id("courses")),
    title: v.string(),
    description: v.string(),
    location: v.optional(v.string()),
    startDate: v.number(),
    endDate: v.number(),
    type: v.union(
      v.literal("lecture"),
      v.literal("assignment"),
      v.literal("exam"),
      v.literal("other"),
    ),
    linkedEventIds: v.optional(v.array(v.id("calendarEvents"))),
    // Zachowane opcjonalnie dla wstecznej kompatybilności ze starszymi rekordami.
    status: v.optional(v.boolean()),
  })
    .index("by_createdBy_and_startDate", ["createdBy", "startDate"])
    .index("by_courseId_and_startDate", ["courseId", "startDate"])
    .index("by_startDate", ["startDate"]),

  eventParticipants: defineTable({
    userId: v.string(), // Better Auth user ID
    eventId: v.id("calendarEvents"),
  })
    .index("by_userId", ["userId"])
    .index("by_eventId", ["eventId"])
    .index("by_userId_and_eventId", ["userId", "eventId"]),

  userTasks: defineTable({
    userId: v.string(), // Better Auth user ID
    courseId: v.optional(v.id("courses")),
    courseLabel: v.optional(v.string()),
    title: v.string(),
    dueDate: v.number(),
    isCompleted: v.boolean(),
    isUrgent: v.boolean(),
  })
    .index("by_userId_and_dueDate", ["userId", "dueDate"])
    .index("by_userId_and_isCompleted", ["userId", "isCompleted"])
    .index("by_userId_and_isCompleted_and_dueDate", [
      "userId",
      "isCompleted",
      "dueDate",
    ]),
});
