import { requirePortalSession } from "@/lib/portal-session";
import { cookies } from "next/headers";
import SidebarWrapper from "@/components/sidebar-wrapper";
import {
  parsePreferencesCookie,
  preferencesCookieName,
} from "@/lib/preferences";

export default async function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requirePortalSession();
  const cookieStore = await cookies();
  const initialPreferences = parsePreferencesCookie(
    cookieStore.get(preferencesCookieName)?.value,
  );
  return (
    <SidebarWrapper initialPreferences={initialPreferences}>
      {children}
    </SidebarWrapper>
  );
}
