"use client";

import { Download, FileText, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  chip,
  iconButton,
  primaryButton,
  sectionHeader,
} from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

type Entry = { id: number; file: File; added: number };

function readFiles(owner: string, change?: (store: IDBObjectStore) => void) {
  return new Promise<Entry[]>((resolve, reject) => {
    const request = indexedDB.open("student-files-v1:" + owner, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("files", {
        keyPath: "id",
        autoIncrement: true,
      });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("files", change ? "readwrite" : "readonly");
      db.close();
      tx.onabort = () => reject(tx.error);
      const store = tx.objectStore("files");
      try {
        change?.(store);
        const list = store.getAll();
        tx.oncomplete = () => resolve(list.result.reverse());
      } catch (error) {
        tx.abort();
        reject(error);
      }
    };
  });
}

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

export function PersonalFiles({ owner }: { owner: string }) {
  const { open } = usePortal();
  const picker = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<Entry[]>();
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    readFiles(owner).then(
      (items) => {
        if (active) setFiles(items);
      },
      () => {
        if (active)
          toast.error("Nie udało się odczytać plików z przeglądarki.");
      },
    );
    return () => {
      active = false;
    };
  }, [owner]);

  async function add(selected: File[]) {
    if (!selected.length || busy || !files) return;
    setBusy(true);
    try {
      setFiles(
        await readFiles(owner, (store) => {
          for (const file of selected) store.add({ file, added: Date.now() });
        }),
      );
    } catch {
      toast.error(
        "Nie udało się zapisać plików. Sprawdź wolne miejsce na urządzeniu.",
      );
    } finally {
      setBusy(false);
    }
  }

  function confirmRemoval({ id, file }: Entry) {
    open({
      title: "Usunąć plik?",
      body: (
        <>
          <p>Plik „{file.name}” zostanie usunięty z tej przeglądarki.</p>
          <div className="flex justify-end gap-2">
            <button className={chip} onClick={() => open(null)}>
              Anuluj
            </button>
            <button
              className={primaryButton}
              onClick={async () => {
                open(null);
                try {
                  setFiles(await readFiles(owner, (store) => store.delete(id)));
                } catch {
                  toast.error("Nie udało się usunąć pliku.");
                }
              }}
            >
              Usuń plik
            </button>
          </div>
        </>
      ),
    });
  }

  return (
    <section>
      <h2 className={sectionHeader}>Moje pliki</h2>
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
        disabled={!files || busy}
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
      <ul className="mt-2">
        {files?.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center border-b border-rule last:border-0"
          >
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
        ))}
      </ul>
    </section>
  );
}
