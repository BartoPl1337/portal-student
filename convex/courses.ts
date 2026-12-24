import { query } from "./_generated/server";
import { authComponent } from "./auth";
import { getCurrentUser } from "./helpers/auth";

export const getCourses = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUser(ctx);

    const participants = await ctx.db
      .query("courseParticipants")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .take(30);

    const courses = await Promise.all(
      participants.map(async (p) => {
        const course = await ctx.db.get("courses", p.courseId);

        if (!course) return null;

        const teacher = await authComponent.getAnyUserById(
            ctx,
            course.teacherId
        );
        return {
            ...course,
            teacherName: teacher?.name ?? "Nieznany prowadzący"
        }
      }),
    );

    // Zabezpiecznie jak kurs zostanie usuniety a uzytkownik z niego nie
    return courses.filter((course) => course != null);
  },
});

// export const get
