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
          .take(100);
      }),
    );

    const files = materials.flat();

    const teacherIds = [
      ...new Set(files.map((material) => material.uploadedBy)),
    ];

    const teachers = await Promise.all(
      teacherIds.map(async (id) => {
        const teacher = await authComponent.getAnyUserById(ctx, id);
        return [id, teacher?.name ?? "Nieznany prowadzący"] as const;
      }),
    );
    const teacherMap = new Map(teachers);

    return files.map((material) => ({
      ...material,
      uploadedByName: teacherMap.get(material.uploadedBy),
    }));
  },
});
