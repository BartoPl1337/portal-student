export const portal =
  "relative isolate overflow-hidden bg-(--base) font-sans text-[15px] leading-[1.45] tracking-[-0.15px] text-ink before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-[image:var(--picture)] before:bg-cover before:bg-center before:filter-(--filter) data-[light=true]:before:opacity-40 data-[light=false]:data-[wall=2]:before:opacity-55 data-[wall=3]:before:brightness-65";

export const glass =
  "border border-edge shadow-glass backdrop-filter-(--glass) transition-[width,border-radius,background-color,box-shadow]";
export const panel = `${glass} min-w-0 overflow-auto overscroll-contain rounded-[29px] [background:var(--panel)] duration-250 [scrollbar-width:thin] mobile:rounded-[22px]`;
export const brand =
  "flex items-center gap-2.5 text-[18px] font-[720] tracking-[-0.75px] mobile:text-[16px] mobile:whitespace-nowrap [&_svg]:size-[25px] [&_svg]:text-accent mobile:[&_svg]:w-[21px]";

export const field =
  "w-full min-w-0 rounded-xl border border-rule bg-hover px-[13px] py-[11px] [&_option]:bg-solid";

export const sectionHeader =
  "mb-[7px] flex min-h-[34px] items-center justify-between gap-2.5 mobile:flex-wrap";
export const row =
  "min-h-[60px] w-full gap-3 border-b border-rule px-[3px] py-3 wrap-anywhere last:border-0 target:bg-active hover:rounded-[11px] mobile:gap-2 [&_b]:font-[590] [&_small]:text-[14px] mobile:[&_small]:text-[13px] [&_svg]:text-dim";

export const heading = "mb-[25px] compact:mb-[18px] short:mb-[18px]";

export const newsSpacing = "mt-[27px] compact:mt-[18px] short:mt-3.5";
