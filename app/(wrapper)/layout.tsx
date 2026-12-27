import SidebarWrapper from "@/components/layout/sidebar-wrapper";
import { isAuthenticated } from "@/lib/auth-server";
import { cache } from "react";
import { redirect } from "next/navigation";

const getRequestTime = cache(Date.now);

export default async function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (!(await isAuthenticated())) redirect("/login");
  return (
    <SidebarWrapper initialTime={getRequestTime()}>{children}</SidebarWrapper>
  );
}
