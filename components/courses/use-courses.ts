import { useConvexAuth, useQuery_experimental as useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

// For the sidebar and dialogs. They render outside the page error boundary,
// so a failed query must not throw here.
export function useCourses() {
  const { isAuthenticated } = useConvexAuth();
  const result = useQuery({
    query: api.courses.getCourseList,
    args: isAuthenticated ? {} : "skip",
  });
  return {
    courses: result.status === "success" ? result.data.courses : [],
    truncated: result.status === "success" && result.data.truncated,
    isLoading: result.status === "pending",
  };
}
