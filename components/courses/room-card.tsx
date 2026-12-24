import { GraduationCap } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { type Course } from "./types";

const card =
  "gap-4 rounded-[29px] border border-edge bg-[linear-gradient(130deg,var(--active),transparent)] p-[22px] mobile:rounded-[20px] mobile:p-4 [&>svg]:size-[30px] [&>svg]:text-accent";

export function RoomCard({ course }: { course: Course }) {
  return (
    <Link
      href={`/courses?room=${course._id}`}
      className={cn(
        card,
        "min-h-[138px] flex-col items-start gap-2 rounded-[22px] p-[15px] hover:bg-active mobile:min-h-[112px] mobile:gap-2 mobile:p-3.5 mobile:[&>svg]:size-6",
      )}
    >
      <GraduationCap />
      <b className="text-[17px] leading-[1.2] tracking-tight wrap-anywhere">
        {course.name}
      </b>
      <small className="mt-auto">{course.teacherName}</small>
    </Link>
  );
}
