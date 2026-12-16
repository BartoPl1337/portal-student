type CookieEntry = {
  name: string;
  value?: string;
};

// Wykrywa ciasteczka sesyjne Better Auth / Convex JWT bez odpytywania backendu,
// właściwa weryfikacja odbywa się w Convex.
export function hasAuthSessionCookie(cookies: readonly CookieEntry[]): boolean {
  return cookies.some(
    (cookie) =>
      Boolean(cookie.value) &&
      /^(?:__Secure-)?better-auth\.(?:session_token|convex_jwt)$/.test(
        cookie.name,
      ),
  );
}
