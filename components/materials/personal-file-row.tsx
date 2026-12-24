import { Download, FileText, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { iconButton } from "@/components/shared/portal-styles";
import { type Entry } from "./file-storage";

function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function size(bytes: number) {
  const unit = bytes >= 1e6 ? "MB" : bytes >= 1000 ? "kB" : "B";
  const value = bytes / (unit === "MB" ? 1e6 : unit === "kB" ? 1000 : 1);
  return (
    value.toLocaleString("pl-PL", { maximumFractionDigits: 1 }) + " " + unit
  );
}

export function PersonalFileRow({
  entry,
  confirmRemoval,
}: {
  entry: Entry;
  confirmRemoval: (entry: Entry) => void;
}) {
  return (
    <li className="flex items-center border-b border-rule last:border-0">
      <button
        className="min-w-0 flex-1 rounded-xl px-[3px] py-3"
        aria-label={"Pobierz " + entry.file.name}
        onClick={() => download(entry.file)}
      >
        <FileText className="text-accent" />
        <span className="min-w-0 flex-1 wrap-anywhere">
          <b className="font-[590]">{entry.file.name}</b>
          <small>
            {size(entry.file.size)} ·{" "}
            {new Date(entry.added).toLocaleDateString("pl-PL")}
          </small>
        </span>
        <Download className="mx-2 text-dim" />
      </button>
      <button
        className={cn(iconButton, "size-11 text-dim hover:text-urgent")}
        aria-label={"Usuń " + entry.file.name}
        onClick={() => confirmRemoval(entry)}
      >
        <Trash2 />
      </button>
    </li>
  );
}
