import { GraduationCap } from "lucide-react";
import Link from "next/link";
import { useCourses } from "@/components/courses/use-courses";
import { cn } from "@/lib/utils";

export function Shortcuts({ sidebar = false }: { sidebar?: boolean }) {
  const { courses, isLoading } = useCourses();
  if (!courses.length)
    return (
      <small className={cn(sidebar && "mx-3")}>
        {isLoading ? "Ładowanie…" : "Brak pokoi"}
      </small>
    );
  return courses.slice(0, 3).map(({ _id, name }) => (
    <Link
      className={cn(
        "min-w-0 px-3 py-2 text-[14px] [&_svg]:w-[17px] [&_svg]:text-accent",
        sidebar
          ? "w-full rounded-xl font-[520] whitespace-nowrap py-[clamp(4px,4dvh-24px,8px)]"
          : "max-w-[240px] rounded-[18px] bg-hover hover:bg-active",
      )}
      key={_id}
      title={name}
      href={`/courses?room=${_id}`}
    >
      <GraduationCap />
      <span className="min-w-0 truncate">{name}</span>
    </Link>
  ));
}
