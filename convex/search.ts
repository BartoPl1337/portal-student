import { v } from "convex/values";
import { query } from "./_generated/server";
import { getCurrentUser } from "./helpers/auth";
import { getUserCourses } from "./helpers/courses";
import schema from "./schema";

export const searchPortal = query({
  args: { term: v.string() },
  returns: v.object({
    materials: v.array(
      v.object({
        _id: v.id("courseResources"),
        title: v.string(),
        courseId: v.id("courses"),
        courseName: v.string(),
      }),
    ),
    events: v.array(
      v.object({
        _id: v.id("calendarEvents"),
        title: v.string(),
        startDate: v.number(),
        visibility: v.union(v.literal("private"), v.literal("course")),
        type: schema.tables.calendarEvents.validator.fields.type,
      }),
    ),
    coursesTruncated: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const { user } = await getCurrentUser(ctx);
    const term = args.term.trim().slice(0, 100);
    if (term.length < 2)
      return { materials: [], events: [], coursesTruncated: false };

    const { courses, truncated } = await getUserCourses(ctx, user._id);
    const [ownEvents, ...matches] = await Promise.all([
      ctx.db
        .query("calendarEvents")
        .withSearchIndex("search_title", (q) =>
          q
            .search("title", term)
            .eq("createdBy", user._id)
            .eq("visibility", "private"),
        )
        .take(10),
      // Search each course separately, so results never leave the user's courses.
      ...courses.map(async ({ _id: courseId, name }) => {
        const [materials, events] = await Promise.all([
          ctx.db
            .query("courseResources")
            .withSearchIndex("search_title", (q) =>
              q.search("title", term).eq("courseId", courseId),
            )
            .take(5),
          ctx.db
            .query("calendarEvents")
            .withSearchIndex("search_title", (q) =>
              q
                .search("title", term)
                .eq("courseId", courseId)
                .eq("visibility", "course"),
            )
            .take(5),
        ]);
        return {
          materials: materials.map(({ _id, title }) => ({
            _id,
            title,
            courseId,
            courseName: name,
          })),
          events,
        };
      }),
    ]);
    return {
      coursesTruncated: truncated,
      materials: matches.flatMap(({ materials }) => materials).slice(0, 20),
      events: [...ownEvents, ...matches.flatMap(({ events }) => events)]
        .slice(0, 20)
        .map(({ _id, title, startDate, visibility, type }) => ({
          _id,
          title,
          startDate,
          visibility,
          type,
        })),
    };
  },
});
