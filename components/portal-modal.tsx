"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { sectionHeader } from "./portal-styles";

export type PortalModalState = {
  title: string;
  body?: ReactNode;
};

export function PortalModal({
  modal,
  close,
  container,
  children,
}: {
  modal: PortalModalState | null;
  close: () => void;
  container: HTMLElement | null;
  children: ReactNode;
}) {
  const isCentered = Boolean(modal?.body);
  return (
    <Dialog.Root
      open={Boolean(modal)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) close();
      }}
    >
      <Dialog.Portal container={container ?? undefined}>
        <Dialog.Overlay
          className={cn(
            "fixed inset-0 z-40",
            isCentered
              ? "bg-[#01071942] backdrop-blur-[4px]"
              : "bg-[#0000000a]",
          )}
        />
        <Dialog.Content
          aria-describedby={undefined}
          onClick={(event) => {
            if (
              event.target instanceof Element &&
              event.target.closest("a")
            ) {
              close();
            }
          }}
          className={cn(
            "fixed z-50 overflow-auto rounded-[23px] border border-edge bg-solid/94 text-ink shadow-[0_28px_90px_#0005,inset_0_1px_2px_#ffffff42] backdrop-filter-(--glass) [scrollbar-width:thin] motion-safe:animate-portal motion-safe:[animation-duration:180ms] [&_p]:mt-3.5 [&_p]:mb-[18px] [&_p]:wrap-anywhere [&_p]:whitespace-pre-line focus:outline-none",
            isCentered
              ? "top-1/2 left-1/2 max-h-[90dvh] w-[min(450px,94vw)] -translate-x-1/2 -translate-y-1/2 p-6"
              : "top-1/2 right-[3%] max-h-[95dvh] w-[min(392px,94vw)] -translate-y-1/2 p-[22px] mobile:right-auto mobile:left-1/2 mobile:max-h-[94dvh] mobile:-translate-x-1/2 mobile:p-[17px]",
          )}
        >
          <div className={cn(sectionHeader, isCentered ? "mb-[18px]" : "mb-1.5")}>
            <Dialog.Title className="min-w-0 text-[19px] font-bold tracking-[-0.035em] wrap-anywhere">
              {modal?.title}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                className="rounded-full p-[7px] text-[13px] text-accent [&_svg]:size-4"
                aria-label="Zamknij"
              >
                <X />
              </button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
