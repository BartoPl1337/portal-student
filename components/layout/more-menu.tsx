import { Button } from "@/components/ui/button";
import { row } from "@/components/shared/portal-styles";
import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { navigation } from "@/components/data/portal-data";

export const moreLinks = navigation.filter((item) => !item.dock);

export function MoreMenu({ customize }: { customize: () => void }) {
  return (
    <>
      {moreLinks.map(({ label, href, icon: Icon }) => (
        <Link className={row} key={href} href={href}>
          <Icon />
          {label}
        </Link>
      ))}
      <Button variant="row" onClick={customize}>
        <SlidersHorizontal />
        Wygląd i nawigacja
      </Button>
    </>
  );
}
