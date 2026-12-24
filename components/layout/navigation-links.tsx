import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigation } from "@/components/data/portal-data";
import {
  dockItem,
  railItem,
  navItem,
  tooltip,
  railLabel,
} from "./sidebar-styles";

const railLinks = navigation.filter((item) => !item.secondary);
const dockLinks = navigation.filter((item) => item.dock);
export function NavigationLinks({
  mode,
}: {
  mode: "dock" | "compact" | "expanded";
}) {
  const path = usePathname();
  const mobile = mode === "dock";
  const links = mobile ? dockLinks : railLinks;
  const linkStyle = mobile
    ? dockItem
    : cn(
        railItem,
        navItem,
        mode === "compact" && tooltip,
        "h-[clamp(40px,10dvh-20px,50px)] aria-[current=page]:font-[650] [&_svg]:mx-[15px] [&_svg]:size-[22px]",
      );
  const badgePosition = {
    dock: "top-px right-[10%]",
    compact: "top-[3px] right-px",
    expanded: "top-[calc(50%-9px)] right-[15px]",
  }[mode];
  return links.map(({ label, href, icon: Icon, count }) => (
    <Link
      key={href}
      href={href}
      aria-label={count ? `${label}, nieprzeczytane: ${count}` : label}
      className={linkStyle}
      data-tip={label}
      aria-current={path === href ? "page" : undefined}
    >
      <Icon />
      <span className={mobile ? undefined : railLabel}>{label}</span>
      {count && (
        <span
          className={cn(
            "absolute min-w-[18px] rounded-full bg-accent text-center text-[11px] leading-[18px] font-[650] text-on-accent transition-[top,right] duration-250",
            badgePosition,
          )}
        >
          {count}
        </span>
      )}
    </Link>
  ));
}
