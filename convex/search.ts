import { v } from "convex/values";
import { query } from "./_generated/server";
import { getCurrentUser } from "./helpers/auth";
import { getUserParticipations } from "./helpers/courses";

export const searchPortal = query({
  args: { term: v.string() },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUser(ctx);
    const term = args.term.trim().slice(0, 100);
    if (term.length < 2) return { materials: [], events: [] };

    const participants = await getUserParticipations(ctx, user._id);
    const courseIds = [...new Set(participants.map((p) => p.courseId))];
    const [ownEvents, ...courses] = await Promise.all([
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
      ...courseIds.map(async (courseId) => {
        const [course, materials, events] = await Promise.all([
          ctx.db.get("courses", courseId),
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
          materials: course
            ? materials.map(({ _id, title }) => ({
                _id,
                title,
                courseId,
                courseName: course.name,
              }))
            : [],
          events,
        };
      }),
    ]);
    return {
      materials: courses.flatMap(({ materials }) => materials).slice(0, 20),
      events: [...ownEvents, ...courses.flatMap(({ events }) => events)]
        .slice(0, 20)
        .map(({ _id, title, startDate }) => ({ _id, title, startDate })),
    };
  },
});
