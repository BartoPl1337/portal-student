import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";

export function PasswordToggle({
  visible,
  onClick,
}: {
  visible: boolean;
  onClick: () => void;
}) {
  const Icon = visible ? EyeOff : Eye;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="absolute right-1 size-auto rounded-full p-3 hover:bg-hover hover:text-dim focus-visible:outline-solid focus-visible:ring-0"
      aria-label={visible ? "Ukryj hasło" : "Pokaż hasło"}
      onClick={onClick}
    >
      <Icon className="size-[19px]" />
    </Button>
  );
}
