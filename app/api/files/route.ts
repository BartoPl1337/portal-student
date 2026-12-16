import { cookies } from "next/headers";
import { hasAuthSessionCookie } from "@/lib/auth-cookies";
import { getToken } from "@/lib/auth-server";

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
  return new Response(response.body, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        response.headers.get("Content-Disposition") ?? "attachment",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
