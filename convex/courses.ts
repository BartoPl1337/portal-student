import { query } from "./_generated/server";
import { authComponent } from "./auth";
import { getUserParticipations } from "./helpers/courses";

export const getCourses = query({
  args: {},
  handler: async (ctx) => {
    const participants = await getUserParticipations(ctx);

    const courses = await Promise.all(
      participants.map(async (p) => {
        const course = await ctx.db.get("courses", p.courseId);

        if (!course) return null;

        const teacher = await authComponent.getAnyUserById(
          ctx,
          course.teacherId,
        );
        return {
          ...course,
          teacherName: teacher?.name ?? "Nieznany prowadzący",
        };
      }),
    );

    // Zabezpiecznie jak kurs zostanie usuniety a uzytkownik z niego nie
    return courses.filter((course) => course != null);
  },
});

export const getMaterials = query({
  args: {},
  handler: async (ctx) => {
    const participants = await getUserParticipations(ctx);

    const materials = await Promise.all(
      participants.map((p) => {
        return ctx.db
          .query("courseResources")
          .withIndex("by_courseId", (q) => q.eq("courseId", p.courseId))
          .take(30);
      }),
    );
    return materials.flat();
  },
});
