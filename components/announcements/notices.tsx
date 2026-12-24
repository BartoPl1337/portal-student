"use client";

import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { news } from "@/components/data/portal-data";
import { row } from "@/components/shared/portal-styles";
import { usePortal } from "@/components/layout/portal-context";

export function Notices() {
  const { notice } = usePortal();
  return news.map((item, index) => (
    <button
      id={`news-${index}`}
      key={item.title}
      className={cn(
        row,
        "min-h-[47px] justify-between text-[14px] compact:min-h-[42px] short:min-h-10",
      )}
      onClick={() => notice(item)}
    >
      {item.title}
      <ChevronRight />
    </button>
  ));
}
