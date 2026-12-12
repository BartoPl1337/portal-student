import SidebarWrapper from "@/components/sidebar-wrapper";
import "@/components/dashboard.css";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <SidebarWrapper>{children}</SidebarWrapper>;
}
