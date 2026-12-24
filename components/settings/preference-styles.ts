import { chip } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";

export const title =
  "mt-[19px] mb-[9px] flex justify-between text-[14px] font-semibold";
export const choice =
  "group min-w-0 flex-1 flex-col justify-center gap-[7px] rounded-xl py-1 text-[12px] text-dim aria-pressed:font-[620] aria-pressed:text-ink mobile:text-[11px]";
export const sample =
  "grid place-items-center group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-accent";
export const settingsButton = cn(
  chip,
  "px-3 py-[9px] text-[13px] mobile:px-[7px] mobile:text-[12px]",
);
