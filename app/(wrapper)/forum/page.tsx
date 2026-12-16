import { requirePortalSession } from "@/lib/portal-session";
import type { Metadata } from "next";
import { ForumView } from "@/components/forum-view";

export const metadata: Metadata = { title: "Forum" };

export default async function ForumPage({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string | string[] }>;
}) {
  await requirePortalSession();
  const { thread } = await searchParams;
  return (
    <ForumView initialThread={typeof thread === "string" ? thread : undefined} />
  );
}
