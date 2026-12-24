import { cn } from "@/lib/utils";

export const tooltip =
  "after:pointer-events-none after:absolute after:top-1/2 after:left-[calc(100%+17px)] after:z-6 after:hidden after:-translate-y-1/2 after:rounded-xl after:border after:border-edge after:bg-solid after:px-3 after:py-[7px] after:text-[13px] after:font-medium after:whitespace-nowrap after:text-ink after:shadow-[0_6px_25px_#0004] after:content-[attr(data-tip)] hover:after:block focus-visible:after:block";
export const railItem =
  "relative flex h-[50px] shrink-0 items-center gap-0 rounded-full text-[14px] font-[520] whitespace-nowrap";
export const navItem =
  "aria-[current=page]:bg-active aria-[current=page]:text-accent aria-[current=page]:shadow-[inset_0_1px_2px_#ffffff55,0_3px_10px_#02161c19]";
export const dockItem = cn(
  navItem,
  "relative h-[55px] min-w-0 flex-1 flex-col justify-center gap-1 rounded-[19px] text-[11px] font-[520] aria-[current=page]:font-[550] [&_svg]:size-5",
);
export const railLabel =
  "max-w-0 overflow-hidden opacity-0 [transition:opacity_.15s,max-width_.26s] expanded:max-w-[173px] expanded:opacity-100 expanded:[transition:opacity_.22s_.08s,max-width_.28s]";
