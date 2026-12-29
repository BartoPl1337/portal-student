import { Button } from "@/components/ui/button";
import { sectionHeader } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { type Modal } from "./portal-context";

export function Dialog({
  modal,
  close,
  children,
}: {
  modal: Modal;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="caption"
      className={cn(
        "fixed inset-0 z-5 m-auto overflow-auto rounded-[23px] border border-edge bg-solid/94 text-ink shadow-[0_28px_90px_#0005,inset_0_1px_2px_#ffffff42] backdrop-filter-(--glass) [scrollbar-width:thin] motion-safe:open:animate-portal motion-safe:open:[animation-duration:180ms] [&_p]:mt-3.5 [&_p]:mb-[18px] [&_p]:wrap-anywhere [&_p]:whitespace-pre-line",
        modal.body
          ? "max-h-[90%] w-[min(450px,94%)] p-6 backdrop:bg-[#01071942] backdrop:backdrop-blur-[4px]"
          : "mr-[3%] max-h-[95%] w-[min(392px,94%)] p-[22px] backdrop:bg-[#0000000a] mobile:m-auto mobile:max-h-[94%] mobile:p-[17px]",
      )}
      onCancel={close}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) close();
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          close();
      }}
    >
      <div className={cn(sectionHeader, modal.body ? "mb-[18px]" : "mb-1.5")}>
        <h2 className="min-w-0 wrap-anywhere" id="caption">
          {modal.title}
        </h2>
        <Button
          variant="icon-round"
          className="p-[7px] text-[13px] text-accent [&_svg]:size-4"
          aria-label="Zamknij"
          onClick={close}
        >
          <X />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
