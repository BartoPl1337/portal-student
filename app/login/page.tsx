import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { hasPortalSession } from "@/lib/portal-session";
import {
  parsePreferencesCookie,
  preferencesCookieName,
} from "@/lib/preferences";

export const metadata = { title: "Logowanie" };

export default async function LoginPage() {
  const cookieStore = await cookies();
  if (await hasPortalSession()) redirect("/");

  const initialPreferences = parsePreferencesCookie(
    cookieStore.get(preferencesCookieName)?.value,
  );
  return (
    <LoginForm
      initialPreferences={initialPreferences}
      demoEnabled={isDemoModeEnabled()}
    />
  );
}
