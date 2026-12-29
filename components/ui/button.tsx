import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { row } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";

const standard =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const pill =
  "justify-center gap-[7px] rounded-full px-4 py-2.5 text-[14px] font-[550]";

const buttonVariants = cva(
  "disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        primary: `${pill} bg-accent text-on-accent shadow-[inset_0_1px_1px_#ffffff87,0_4px_10px_#0001] hover:bg-accent hover:brightness-105`,
        chip: `${pill} bg-active hover:bg-hover`,
        "icon-round": "justify-center rounded-full p-[9px] mobile:p-[7px]",
        row,
        "file-row": "min-w-0 flex-1 rounded-xl px-[3px] py-3 wrap-anywhere",
        choice:
          "group min-w-0 flex-1 flex-col justify-center gap-[7px] rounded-xl py-1 text-[12px] text-dim aria-pressed:font-[620] aria-pressed:text-ink mobile:text-[11px]",
        segment: "text-[13px] aria-pressed:bg-active aria-pressed:text-accent",
        default: [
          standard,
          "bg-primary text-primary-foreground hover:bg-primary/90",
        ],
        destructive: [
          standard,
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        ],
        outline: [
          standard,
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        ],
        secondary: [
          standard,
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ],
        ghost: [
          standard,
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        ],
        link: [standard, "text-primary underline-offset-4 hover:underline"],
      },
      size: {
        default: "",
        compact: "px-3 py-[9px] text-[13px] mobile:px-[7px] mobile:text-[12px]",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    compoundVariants: [
      {
        variant: [
          "default",
          "destructive",
          "outline",
          "secondary",
          "ghost",
          "link",
        ],
        size: "default",
        class: "h-9 px-4 py-2 has-[>svg]:px-3",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
