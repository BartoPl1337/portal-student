import type { api } from "@/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type Course = FunctionReturnType<typeof api.courses.getCourses>[number];
export type Materials = FunctionReturnType<
  typeof api.courses.getCourseMaterials
>["page"][number];
