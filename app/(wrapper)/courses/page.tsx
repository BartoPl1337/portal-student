import { Courses } from "@/components/courses/courses";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{
    room?: string | string[];
    tab?: string | string[];
    material?: string | string[];
  }>;
}) {
  const { room, tab, material } = await searchParams;
  return (
    <Courses
      showAnnouncement={tab === "announcements"}
      selected={typeof room === "string" ? room : undefined}
      materialId={typeof material === "string" ? material : undefined}
    />
  );
}
