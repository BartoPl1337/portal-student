import { NextResponse, type NextRequest } from "next/server";
import { hasAuthSessionCookie } from "@/lib/auth-cookies";
import { hasDemoCookie, isDemoModeEnabled } from "@/lib/demo-mode";
import { buildSecurityHeaders } from "@/lib/security-headers";

// Szybkie przekierowanie gości. Serwer sprawdza sesję także w każdej stronie.
export function proxy(request: NextRequest) {
  const cookies = request.cookies.getAll();
  const guest =
    request.nextUrl.pathname !== "/login" &&
    !hasAuthSessionCookie(cookies) &&
    !(isDemoModeEnabled() && hasDemoCookie(cookies));
  const response = guest
    ? NextResponse.redirect(new URL("/login", request.url))
    : NextResponse.next();
  for (const header of buildSecurityHeaders()) {
    response.headers.set(header.key, header.value);
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|pdf)$).*)",
  ],
};
