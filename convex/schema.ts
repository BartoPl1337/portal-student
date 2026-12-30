import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Id jest automatycznie generowany przez Convex
// createdAt jest automatycznie generowany przez Convex

export default defineSchema({
  userProfiles: defineTable({
    userId: v.string(), // Better Auth user ID
    role: v.union(
      v.literal("student"),
      v.literal("teacher"),
      v.literal("admin"),
    ),
    dateOfBirth: v.number(),
    faculty: v.string(),
  }).index("by_userId", ["userId"]),

  conversations: defineTable({}),

  conversationMembers: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(), // Better Auth user ID
  }),

  messages: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(), // Better Auth user ID
    content: v.string(),
  }),

  notifications: defineTable({
    userId: v.string(), // Better Auth user ID
    type: v.union(
      v.literal("new_message"),
      v.literal("forum_reply"),
      v.literal("new_material"),
    ),
    content: v.string(),
    isRead: v.boolean(),
  }),

  courses: defineTable({
    teacherId: v.string(), // Better Auth user ID
    name: v.string(), // nazwa kursu
    description: v.string().optional(), // opis kursu
    groupId: v.string(), // grupa #TODO zastanowic sie gdzie sie nadaje grupe i skasd ma pobierac
    icon: v.string().optional(), // ikona
    startDate: v.number(), // data rozpoczęcia kursu
    endDate: v.number(), // data zakończenia kursu
    updatedAt: v.number(),
  })
    .index("by_teacherId", ["teacherId"])
    .index("by_groupId", ["groupId"]),

  courseResources: defineTable({
    courseId: v.id("courses"),
    uploadedBy: v.string(), // Better Auth user ID
    title: v.string(),
    description: v.string().optional(),
    fileUrl: v.string(), // TODO zmienic na convex storage
  })
    .index("by_courseId", ["courseId"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["courseId"],
    }),

  courseAnnouncements: defineTable({
    courseId: v.id("courses"),
    createdBy: v.string(), // ID użytkownika, który utworzył ogłoszenie
    title: v.string(), // tytuł
    content: v.string(), // treść
  }).index("by_courseId", ["courseId"]),

  courseParticipants: defineTable({
    courseId: v.id("courses"),
    userId: v.string(), // Better Auth user ID
  })
    .index("by_courseId_and_userId", ["courseId", "userId"])
    .index("by_userId", ["userId"]),

  favoriteResources: defineTable({
    resourceId: v.id("courseResources"),
    userId: v.string(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_and_resourceId", ["userId", "resourceId"]),

  grades: defineTable({
    courseId: v.id("courses"),
    studentId: v.string(), // Better Auth user ID
    title: v.string(),
    teacherId: v.string(),
    grade: v.number(), // ocena
    comment: v.string().optional(),
    updatedAt: v.number(), // data aktualizacji
  }).index("by_courseId_and_studentId", ["courseId", "studentId"]),

  forumPosts: defineTable({
    userId: v.string(), // Better Auth user ID
    parentPostId: v.optional(v.id("forumPosts")),
    title: v.string(),
    content: v.string(),
    tags: v.array(v.string()),
    updatedAt: v.number(),
  }),

  calendarEvents: defineTable({
    createdBy: v.string(), // Better Auth user ID
    title: v.string(),
    description: v.string().optional(),
    startDate: v.number(),
    endDate: v.number().optional(),
    status: v.boolean(), // true = trwają
    type: v.union(
      v.literal("lecture"),
      v.literal("assignment"),
      v.literal("exam"),
      v.literal("other"),
    ),
    location: v.string().optional(),
    courseId: v.id("courses").optional(),
    visibility: v.union(v.literal("private"), v.literal("course")),
    reminderMinutes: v.number().optional(),
  })
    .index("by_courseId_visibility_startDate", [
      "courseId",
      "visibility",
      "startDate",
    ])
    .index("by_createdBy_visibility_startDate", [
      "createdBy",
      "visibility",
      "startDate",
    ])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["courseId", "createdBy", "visibility"],
    }),

  eventParticipants: defineTable({
    userId: v.string(), // Better Auth user ID
    eventId: v.id("calendarEvents"),
  }).index("by_eventId", ["eventId"]),
});
