"use client";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { news } from "@/components/data/portal-data";
import { usePortal } from "@/components/layout/portal-context";

export function Notices() {
  const { notice } = usePortal();
  return news.map((item, index) => (
    <Button
      variant="row"
      id={`news-${index}`}
      key={item.title}
      className="min-h-[47px] justify-between text-[14px] compact:min-h-[42px] short:min-h-10"
      onClick={() => notice(item)}
    >
      {item.title}
      <ChevronRight />
    </Button>
  ));
}
