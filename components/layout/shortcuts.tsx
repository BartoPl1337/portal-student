import { cn } from "@/lib/utils";
import Link from "next/link";
import { rooms } from "@/components/data/portal-data";

export function Shortcuts({ sidebar = false }: { sidebar?: boolean }) {
  return rooms.slice(0, 3).map(({ short, icon: Icon }, index) => (
    <Link
      className={cn(
        "px-3 py-2 text-[14px] [&_svg]:w-[17px] [&_svg]:text-accent",
        sidebar
          ? "w-full rounded-xl font-[520] whitespace-nowrap py-[clamp(4px,4dvh-24px,8px)]"
          : "rounded-[18px] bg-hover hover:bg-active",
      )}
      key={short}
      href={`/courses?room=${index}`}
    >
      <Icon />
      {short}
    </Link>
  ));
}
