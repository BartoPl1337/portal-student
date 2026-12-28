import { GraduationCap } from "lucide-react";
import { rooms } from "@/components/data/portal-data";
import { row } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";

export function GradeList({ courseName }: { courseName: string }) {
  const grade = rooms.find((room) => room.name === courseName)?.grade;
  return grade ? (
    <div className={cn(row, "flex items-center")}>
      <GraduationCap />
      <div className="flex-1">
        <b>{grade.title}</b>
        <small>Ocena prowadzącego</small>
      </div>
      <b className="text-xl tabular-nums text-accent">{grade.value}</b>
    </div>
  ) : (
    <p className="py-3 text-dim">Nie masz jeszcze ocen z tego przedmiotu.</p>
  );
}
