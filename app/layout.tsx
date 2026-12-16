import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Manrope } from "next/font/google";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { Toaster } from "@/components/ui/sonner";
import { hasAuthSessionCookie } from "@/lib/auth-cookies";
import { getToken } from "@/lib/auth-server";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: {
    default: "Student Portal",
    template: "%s | Student Portal",
  },
  description:
    "Portal studencki dla studentów informatyki — plan zajęć, materiały, ogłoszenia, forum i wiadomości.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialToken: string | null = null;
  const cookieStore = await cookies();
  if (hasAuthSessionCookie(cookieStore.getAll())) {
    try {
      initialToken = (await getToken()) ?? null;
    } catch {
      initialToken = null;
    }
  }

  return (
    <html lang="pl">
      <body className={`${manrope.variable} antialiased`}>
        <ConvexClientProvider initialToken={initialToken}>
          {children}
          <Toaster />
        </ConvexClientProvider>
      </body>
    </html>
  );
}
