"use client";

import { useMutation } from "convex/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Notices } from "@/components/notices";
import {
  field,
  heading,
  newsSpacing,
  primaryButton,
} from "@/components/portal-styles";
import { usePortal } from "@/components/sidebar-wrapper";

function NewAnnouncementForm({ onDone }: { onDone: () => void }) {
  const createAnnouncement = useMutation(api.announcements.create);
  const [title, setTitle] = useState("");
  const [authorLabel, setAuthorLabel] = useState("Dziekanat");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("Uzupełnij tytuł i treść ogłoszenia.");
      return;
    }
    setBusy(true);
    try {
      await createAnnouncement({
        title: title.trim(),
        content: content.trim(),
        authorLabel: authorLabel.trim() || undefined,
      });
      toast.success("Opublikowano ogłoszenie.");
      onDone();
    } catch {
      toast.error("Nie udało się opublikować ogłoszenia.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Tytuł
        <input
          autoFocus
          required
          maxLength={140}
          className={`${field} mt-1`}
          placeholder="Np. Zmiana godzin dziekanatu"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Nadawca
        <input
          maxLength={80}
          className={`${field} mt-1`}
          placeholder="Np. Dziekanat"
          value={authorLabel}
          onChange={(e) => setAuthorLabel(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Treść
        <textarea
          required
          rows={4}
          maxLength={3000}
          className={`${field} mt-1`}
          placeholder="Treść ogłoszenia…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Publikowanie…" : "Opublikuj ogłoszenie"}
      </button>
    </form>
  );
}

export function AnnouncementsView() {
  const { profile, isLive, open } = usePortal();
  const canPublishGlobal = isLive && profile?.role === "admin";

  return (
    <>
      <div className={`${heading} flex items-center justify-between gap-2.5`}>
        <h1>Ogłoszenia</h1>
        {canPublishGlobal && (
          <button
            className={primaryButton}
            onClick={() =>
              open({
                title: "Nowe ogłoszenie uczelniane",
                body: <NewAnnouncementForm onDone={() => open(null)} />,
              })
            }
          >
            <Plus />
            <span className="mobile:hidden">Ogłoszenie</span>
          </button>
        )}
      </div>
      <div className={newsSpacing}>
        <Notices limit={50} showMeta />
      </div>
    </>
  );
}
