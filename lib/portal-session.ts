import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { hasAuthSessionCookie } from "./auth-cookies";
import { fetchAuthQuery } from "./auth-server";
import { hasDemoCookie, isDemoModeEnabled } from "./demo-mode";

export type PortalMode = "live" | "demo";

// Wspólne dla layoutu i stron, wyłącznie w obrębie jednego renderowania.
export const hasPortalSession = cache(async () => {
  if (!hasAuthSessionCookie((await cookies()).getAll())) return false;
  try {
    return Boolean(await fetchAuthQuery(api.auth.getCurrentUser, {}));
  } catch {
    return false;
  }
});

// Zweryfikowana sesja ma pierwszeństwo przed trybem demo.
export const getPortalMode = cache(async (): Promise<PortalMode | null> => {
  if (await hasPortalSession()) return "live";
  if (isDemoModeEnabled() && hasDemoCookie((await cookies()).getAll())) {
    return "demo";
  }
  return null;
});

export async function requirePortalSession(): Promise<PortalMode> {
  const mode = await getPortalMode();
  if (!mode) redirect("/login");
  return mode;
}
