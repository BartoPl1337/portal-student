import { useConvexAuth, useQuery_experimental as useQuery } from "convex/react";
import Link from "next/link";
import { row } from "@/components/shared/portal-styles";
import { api } from "@/convex/_generated/api";

export function LatestRoomNotice() {
  const { isAuthenticated } = useConvexAuth();
  const result = useQuery({
    query: api.courses.getLatestUpdates,
    args: isAuthenticated ? {} : "skip",
  });
  const update = result.status === "success" && result.data[0];
  if (!update) return null;
  const { title, courseName, courseId, fileUrl, _id } = update;
  const target = fileUrl === null ? "tab=announcements" : `material=${_id}`;
  return (
    <Link href={`/courses?room=${courseId}&${target}`} className={row}>
      {courseName} · {title}
    </Link>
  );
}
