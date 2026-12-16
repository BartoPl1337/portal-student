import { cookies } from "next/headers";
import { hasAuthSessionCookie } from "@/lib/auth-cookies";
import { getToken } from "@/lib/auth-server";

const SAFE_INLINE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function GET(request: Request) {
  if (!hasAuthSessionCookie((await cookies()).getAll())) {
    return new Response(null, { status: 401 });
  }
  const token = await getToken();
  if (!token) return new Response(null, { status: 401 });
  const url = new URL("/files", process.env.NEXT_PUBLIC_CONVEX_SITE_URL);
  url.search = new URL(request.url).search;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) return new Response(null, { status: response.status });
  const upstreamType = response.headers.get("Content-Type")?.split(";")[0]?.trim() ?? "";
  const upstreamDisposition = response.headers.get("Content-Disposition") ?? "attachment";
  const allowInlineImage =
    SAFE_INLINE_IMAGE_TYPES.has(upstreamType) &&
    upstreamDisposition.startsWith("inline");
  return new Response(response.body, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": allowInlineImage
        ? upstreamType
        : "application/octet-stream",
      "Content-Disposition": allowInlineImage
        ? upstreamDisposition
        : upstreamDisposition.startsWith("attachment")
          ? upstreamDisposition
          : "attachment",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
