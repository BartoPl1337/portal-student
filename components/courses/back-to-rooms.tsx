import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackToRooms() {
  return (
    <Link
      href="/courses"
      className="mb-3 w-fit rounded-lg py-1 text-[13px] text-dim hover:text-ink [&_svg]:size-4"
    >
      <ArrowLeft />
      Wszystkie pokoje
    </Link>
  );
}
