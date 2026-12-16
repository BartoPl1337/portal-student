import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { hasAuthSessionCookie } from "./auth-cookies";
import { fetchAuthQuery } from "./auth-server";

// Wspólne dla layoutu i stron, wyłącznie w obrębie jednego renderowania.
export const hasPortalSession = cache(async () => {
  if (!hasAuthSessionCookie((await cookies()).getAll())) return false;
  try {
    return Boolean(await fetchAuthQuery(api.auth.getCurrentUser, {}));
  } catch {
    return false;
  }
});

export async function requirePortalSession() {
  if (!(await hasPortalSession())) redirect("/login");
}
