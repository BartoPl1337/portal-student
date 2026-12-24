import SidebarWrapper from "@/components/layout/sidebar-wrapper";
import { isAuthenticated } from "@/lib/auth-server";
import { redirect } from "next/navigation";

export default async function PortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if(!(await isAuthenticated())) redirect("/login") 
  return <SidebarWrapper>{children}</SidebarWrapper>;
}
