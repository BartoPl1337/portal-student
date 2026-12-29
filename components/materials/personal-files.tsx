import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { sectionHeader } from "@/components/shared/portal-styles";
import { usePortal } from "@/components/layout/portal-context";
import { readFiles, type Entry } from "./file-storage";
import { PersonalFileRow } from "./personal-file-row";
import { FileUpload } from "./file-upload";

export function PersonalFiles({ owner }: { owner: string }) {
  const { open } = usePortal();
  const [files, setFiles] = useState<Entry[]>();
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
            <Button variant="chip" onClick={() => open(null)}>
              Anuluj
            </Button>
            <Button
              variant="primary"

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
            </Button>
          </div>
        </>
      ),
    });
  }

  return (
    <section>
      <h2 className={sectionHeader}>Moje pliki</h2>
      <FileUpload ready={!!files} busy={busy} add={add} />
      <ul className="mt-2">
        {files?.map((entry) => (
          <PersonalFileRow
            key={entry.id}
            entry={entry}
            confirmRemoval={confirmRemoval}
          />
        ))}
      </ul>
    </section>
  );
}
