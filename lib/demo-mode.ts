// Tryb demo pozwala przeglądać portal na danych przykładowych bez logowania.
// Nie korzysta z Convex: dane i zmiany pozostają wyłącznie w tej przeglądarce.

export const demoCookieName = "portal-demo";

export function isDemoModeEnabled(
  flag: string | undefined = process.env.NEXT_PUBLIC_DEMO_MODE,
): boolean {
  return flag !== "false";
}

export function hasDemoCookie(
  cookies: ReadonlyArray<{ name: string; value: string }>,
): boolean {
  return cookies.some(
    (cookie) => cookie.name === demoCookieName && cookie.value === "1",
  );
}

export function startDemoSession() {
  document.cookie = `${demoCookieName}=1; path=/; max-age=86400; SameSite=Lax`;
}

export function endDemoSession() {
  document.cookie = `${demoCookieName}=; path=/; max-age=0; SameSite=Lax`;
}
