"use client";

import { useMutation, useQuery } from "convex/react";
import { Download, FileText, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatFileSize } from "@/lib/date-time";
import { maxUploadBytes, uploadFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import {
  chip,
  iconButton,
  primaryButton,
  sectionHeader,
} from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

type DemoEntry = { id: number; file: File; added: number };

function readFiles(owner: string, change?: (store: IDBObjectStore) => void) {
  return new Promise<DemoEntry[]>((resolve, reject) => {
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

function downloadBlob(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function LivePersonalFiles() {
  const { open } = usePortal();
  const picker = useRef<HTMLInputElement>(null);
  const files = useQuery(api.materials.listPersonalFiles, {});
  const deletePersonalFile = useMutation(api.materials.deletePersonalFile);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  async function add(selected: File[]) {
    if (!selected.length || busy) return;
    setBusy(true);
    try {
      let saved = 0;
      for (const file of selected) {
        if (file.size > maxUploadBytes) {
          toast.error(`Plik „${file.name}” przekracza limit 25 MB.`);
          continue;
        }
        await uploadFile(file);
        saved++;
      }
      if (saved > 0) toast.success("Zapisano pliki w chmurze.");
    } catch {
      toast.error("Nie udało się przesłać plików.");
    } finally {
      setBusy(false);
    }
  }

  function confirmRemoval(file: {
    _id: Id<"personalFiles">;
    fileName: string;
  }) {
    open({
      title: "Usunąć plik?",
      body: (
        <>
          <p>
            Plik „{file.fileName}” zostanie trwale usunięty z Twojego konta.
          </p>
          <div className="flex justify-end gap-2">
            <button className={chip} onClick={() => open(null)}>
              Anuluj
            </button>
            <button
              className={primaryButton}
              onClick={async () => {
                open(null);
                try {
                  await deletePersonalFile({ fileId: file._id });
                  toast.success("Usunięto plik.");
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
            {busy ? "Przesyłanie…" : "Dodaj pliki"}
          </b>
          {!busy && (
            <span className="mobile:hidden"> lub przeciągnij je tutaj</span>
          )}
          <small>
            Pliki są przechowywane w Convex File Storage (maks. 25 MB).
          </small>
        </span>
      </button>
      <ul className="mt-2">
        {files?.map((entry) => (
          <li
            key={entry._id}
            className="flex items-center border-b border-rule last:border-0"
          >
            {entry.url ? (
              <a
                className="min-w-0 flex-1 rounded-xl px-[3px] py-3"
                href={entry.url}
                target="_blank"
                rel="noopener"
                download={entry.fileName}
                aria-label={"Pobierz " + entry.fileName}
              >
                <FileText className="text-accent" />
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <b className="font-[590]">{entry.fileName}</b>
                  <small>
                    {formatFileSize(entry.sizeBytes)} ·{" "}
                    {new Date(entry.added).toLocaleDateString("pl-PL")}
                  </small>
                </span>
                <Download className="mx-2 text-dim" />
              </a>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-2.5 px-[3px] py-3 text-dim">
                <FileText />
                <span>{entry.fileName}</span>
              </div>
            )}
            <button
              className={cn(iconButton, "size-11 text-dim hover:text-urgent")}
              aria-label={"Usuń " + entry.fileName}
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

function DemoPersonalFiles({ owner }: { owner: string }) {
  const { open } = usePortal();
  const picker = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<DemoEntry[]>();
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

  function confirmRemoval({ id, file }: DemoEntry) {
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
          <small>
            Tryb demo · pliki są przechowywane lokalnie w tej przeglądarce.
          </small>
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
              onClick={() => downloadBlob(entry.file)}
            >
              <FileText className="text-accent" />
              <span className="min-w-0 flex-1 wrap-anywhere">
                <b className="font-[590]">{entry.file.name}</b>
                <small>
                  {formatFileSize(entry.file.size)} ·{" "}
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

export function PersonalFiles() {
  const { isLive, isDemo } = usePortal();
  if (isDemo) return <DemoPersonalFiles owner="demo" />;
  if (!isLive) return <p role="status">Wczytywanie plików…</p>;
  return <LivePersonalFiles />;
}
