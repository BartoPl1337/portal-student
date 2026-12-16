import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import { MessagesView } from "@/components/messages-view";

export const metadata: Metadata = { title: "Wiadomości" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ conversation?: string | string[] }>;
}) {
  await requirePortalSession();
  const { conversation } = await searchParams;
  return (
    <MessagesView
      initialConversation={
        typeof conversation === "string" ? conversation : undefined
      }
    />
  );
}
