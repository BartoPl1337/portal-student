import { notFound } from "next/navigation";
import Dashboard from "@/components/dashboard";
import { navigation } from "@/components/portal-data";

export default async function ModulePreview({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  if (!navigation.some((item) => item.href === `/${module}`)) notFound();
  return <Dashboard />;
}
