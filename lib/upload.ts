import type { Id } from "@/convex/_generated/dataModel";
import { authClient } from "./auth-client";
import { maxUploadBytes } from "./file-limits";

export { maxUploadBytes };

export async function uploadFile(
  file: File,
  course?: { courseId: Id<"courses">; title: string; description: string },
) {
  if (file.size > maxUploadBytes)
    throw new Error("Plik przekracza limit 25 MB.");
  const { data } = await authClient.convex.token();
  if (!data?.token) throw new Error("Brak sesji.");
  const response = await fetch(
    new URL("/files", process.env.NEXT_PUBLIC_CONVEX_SITE_URL),
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${data.token}`,
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": encodeURIComponent(file.name),
        ...(course && {
          "X-Course-Id": course.courseId,
          "X-File-Title": encodeURIComponent(course.title),
          "X-File-Description": encodeURIComponent(course.description),
        }),
      },
      body: file,
    },
  );
  if (!response.ok) throw new Error("Nie udało się przesłać pliku.");
}
