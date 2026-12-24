import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function FileUpload({
  busy,
  ready,
  add,
}: {
  busy: boolean;
  ready: boolean;
  add: (files: File[]) => Promise<void>;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <>
      <input
        ref={picker}
        hidden
        multiple
        type="file"
        onChange={(event) => {
          void add(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <button
        disabled={!ready || busy}
        className={cn(
          "w-full rounded-[18px] border border-dashed border-edge bg-[linear-gradient(110deg,var(--active),transparent)] px-5 py-5 mobile:p-3.5",
          dragging && "border-accent bg-active",
        )}
        onClick={() => picker.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void add(Array.from(event.dataTransfer.files));
        }}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-active text-accent">
          <Upload className="size-6" />
        </span>
        <span>
          <b className="font-semibold text-accent">
            {busy ? "Zapisywanie…" : "Dodaj pliki"}
          </b>
          {!busy && (
            <span className="mobile:hidden"> lub przeciągnij je tutaj</span>
          )}
          <small>Pliki są dostępne tylko w tej przeglądarce.</small>
        </span>
      </button>
    </>
  );
}
