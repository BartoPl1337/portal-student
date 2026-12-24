import { Courses } from "@/components/courses/courses";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string | string[]; tab?: string | string[] }>;
}) {
  const { room, tab } = await searchParams;
  return (
    <Courses
      showAnnouncement={tab === "announcements"}
      selected={typeof room === "string" ? room : undefined}
    />
  );
}
