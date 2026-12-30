import { useConvexAuth, useQuery } from "convex/react";
import { GraduationCap } from "lucide-react";
import { row } from "@/components/shared/portal-styles";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import type { Course } from "./types";

export function GradeList({ courseId }: { courseId: Course["_id"] }) {
  const { isAuthenticated } = useConvexAuth();
  const grades = useQuery(
    api.courses.getMyGrades,
    isAuthenticated ? { courseId } : "skip",
  );
  if (grades === undefined)
    return <p className="py-3 text-dim">Ładowanie ocen…</p>;
  if (!grades.length)
    return (
      <p className="py-3 text-dim">Nie masz jeszcze ocen z tego przedmiotu.</p>
    );
  return grades.map(({ _id, title, comment, grade }) => (
    <div key={_id} className={cn(row, "flex items-center")}>
      <GraduationCap />
      <div className="flex-1">
        <b>{title}</b>
        <small>{comment || "Ocena prowadzącego"}</small>
      </div>
      <b className="text-xl tabular-nums text-accent">
        {grade.toLocaleString("pl-PL", { minimumFractionDigits: 1 })}
      </b>
    </div>
  ));
}
