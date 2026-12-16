import { NextResponse, type NextRequest } from "next/server";
import { hasAuthSessionCookie } from "@/lib/auth-cookies";

// Szybkie przekierowanie gości. Serwer sprawdza sesję także w każdej stronie.
export function proxy(request: NextRequest) {
  const guest =
    request.nextUrl.pathname !== "/login" &&
    !hasAuthSessionCookie(request.cookies.getAll());
  const response = guest
    ? NextResponse.redirect(new URL("/login", request.url))
    : NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|pdf)$).*)",
  ],
};
