import { useConvexAuth, useQuery_experimental as useQuery } from "convex/react";
import { Dialog } from "@/components/layout/dialog";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { MaterialDetails } from "./material-details";

// Search can link to a file outside the pages loaded by MaterialList.
export function MaterialPreview({
  courseId,
  resourceId,
  close,
}: {
  courseId: Id<"courses">;
  resourceId: string;
  close: () => void;
}) {
  const { isAuthenticated } = useConvexAuth();
  const result = useQuery({
    query: api.courses.getMaterial,
    args: isAuthenticated ? { courseId, resourceId } : "skip",
  });
  const file = result.status === "success" ? result.data : null;
  const body = file ? (
    <MaterialDetails file={file} />
  ) : (
    <p role="status">
      {result.status === "pending"
        ? "Ładowanie materiału…"
        : "Nie można otworzyć tego materiału."}
    </p>
  );
  return (
    <Dialog title={file?.title ?? "Materiał"} close={close}>
      {body}
    </Dialog>
  );
}
