"use client";

import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { news } from "./portal-data";
import { row } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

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
