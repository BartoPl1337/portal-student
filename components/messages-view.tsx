"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { ArrowLeft, MessageSquarePlus, Search, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatTimestamp } from "@/lib/date-time";
import { cn } from "@/lib/utils";
import { initialDemoConversations, type DemoConversation } from "./portal-data";
import { chip, field, heading, primaryButton, row } from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

function NewConversationModal({
  onSelect,
}: {
  onSelect: (conversationId: Id<"conversations">) => void;
}) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.messages.listContacts,
    {},
    { initialNumItems: 30 },
  );
  const startConversation = useMutation(api.messages.startConversation);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const term = search.trim().toLocaleLowerCase("pl-PL");
  const filtered = results.filter(
    (contact) =>
      !term ||
      `${contact.name} ${contact.faculty}`
        .toLocaleLowerCase("pl-PL")
        .includes(term),
  );

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 rounded-xl border border-rule bg-hover px-3 focus-within:border-accent">
        <Search className="size-4 text-dim" />
        <input
          autoFocus
          type="search"
          aria-label="Szukaj kontaktu"
          placeholder="Szukaj użytkownika…"
          className="min-w-0 flex-1 py-2 text-sm text-ink placeholder:text-dim"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      {status === "LoadingFirstPage" ? (
        <p className="text-sm text-dim">Wczytywanie kontaktów…</p>
      ) : !filtered.length ? (
        <p className="text-sm text-dim">Brak innych użytkowników w bazie.</p>
      ) : (
        <div className="flex max-h-[340px] flex-col overflow-y-auto [scrollbar-width:thin]">
          {filtered.map((contact) => (
            <button
              key={contact.userId}
              disabled={busyId !== null}
              className={row}
              onClick={async () => {
                setBusyId(contact.userId);
                try {
                  const id = await startConversation({
                    otherUserId: contact.userId,
                  });
                  onSelect(id);
                } catch {
                  toast.error("Nie udało się rozpocząć rozmowy.");
                } finally {
                  setBusyId(null);
                }
              }}
            >
              <span className="min-w-0 flex-1">
                <b>{contact.name}</b>
                <small>
                  {[
                    contact.role === "teacher"
                      ? "Prowadzący"
                      : contact.role === "admin"
                        ? "Administrator"
                        : "Student",
                    contact.faculty || null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
      {status === "CanLoadMore" && (
        <button
          className={cn(chip, "mx-auto px-3 py-1.5 text-xs")}
          onClick={() => loadMore(30)}
        >
          Załaduj więcej kontaktów
        </button>
      )}
    </div>
  );
}

function LiveMessagesView({
  initialConversation,
}: {
  initialConversation?: string;
}) {
  const { open } = usePortal();
  const {
    results: conversations,
    status: conversationsStatus,
    loadMore: loadMoreConversations,
  } = usePaginatedQuery(
    api.messages.listConversations,
    {},
    { initialNumItems: 30 },
  );
  const markRead = useMutation(api.messages.markConversationRead);
  const sendMessage = useMutation(api.messages.sendMessage);

  const [selectedId, setSelectedId] = useState<Id<"conversations"> | null>(
    (initialConversation as Id<"conversations"> | undefined) ?? null,
  );
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const inLoadedList = conversations.find((c) => c._id === selectedId);
  const fetchedSelected = useQuery(
    api.messages.getConversation,
    selectedId && !inLoadedList ? { conversationId: selectedId } : "skip",
  );

  const activeConversation =
    inLoadedList ??
    fetchedSelected ??
    (selectedId === null ? conversations[0] : undefined);
  const activeId = activeConversation?._id ?? null;

  const { results, status, loadMore } = usePaginatedQuery(
    api.messages.listMessages,
    activeId ? { conversationId: activeId } : "skip",
    { initialNumItems: 30 },
  );

  useEffect(() => {
    if (activeConversation?.unread && activeId) {
      void markRead({ conversationId: activeId }).catch(() => {});
    }
  }, [activeConversation?.unread, activeId, markRead]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeId || !draft.trim() || sending) return;
    setSending(true);
    try {
      await sendMessage({ conversationId: activeId, content: draft.trim() });
      setDraft("");
    } catch {
      toast.error("Nie udało się wysłać wiadomości.");
    } finally {
      setSending(false);
    }
  }

  const orderedMessages = [...results].reverse();

  return (
    <>
      <div className={cn(heading, "flex items-center justify-between gap-2.5")}>
        <h1>Wiadomości</h1>
        <button
          className={primaryButton}
          onClick={() =>
            open({
              title: "Nowa rozmowa",
              body: (
                <NewConversationModal
                  onSelect={(id) => {
                    setSelectedId(id);
                    open(null);
                  }}
                />
              ),
            })
          }
        >
          <MessageSquarePlus />
          <span className="mobile:hidden">Nowa rozmowa</span>
        </button>
      </div>

      {conversationsStatus === "LoadingFirstPage" ? (
        <p className="py-4 text-dim">Wczytywanie rozmów…</p>
      ) : !conversations.length && !activeConversation ? (
        <p className="py-4 text-dim">
          Nie masz jeszcze żadnych rozmów. Kliknij „Nowa rozmowa”, aby napisać
          wiadomość.
        </p>
      ) : (
        <div className="grid min-h-[460px] grid-cols-[minmax(220px,290px)_1fr] gap-4 mobile:block">
          <div
            className={cn(
              "flex flex-col rounded-[20px] border border-rule bg-hover p-2",
              selectedId && "mobile:hidden",
            )}
          >
            {conversations.map((conv) => (
              <button
                key={conv._id}
                onClick={() => setSelectedId(conv._id)}
                className={cn(
                  "mb-1 w-full rounded-2xl px-3 py-3 text-left last:mb-0",
                  conv._id === activeId && "bg-active text-accent",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <b className="truncate font-semibold">{conv.title}</b>
                    {conv.unread && (
                      <span
                        className="size-2 shrink-0 rounded-full bg-accent"
                        aria-label="Nieprzeczytane"
                      />
                    )}
                  </span>
                  <small className="truncate">
                    {conv.lastMessagePreview || "Rozpocznij rozmowę…"}
                  </small>
                </span>
              </button>
            ))}
            {conversationsStatus === "CanLoadMore" && (
              <button
                className={cn(chip, "mx-auto mt-2 px-3 py-1.5 text-xs")}
                onClick={() => loadMoreConversations(30)}
              >
                Załaduj starsze rozmowy
              </button>
            )}
          </div>

          {activeConversation && (
            <section
              className={cn(
                "flex min-h-[460px] flex-col rounded-[20px] border border-rule bg-hover p-4",
                !selectedId && "mobile:hidden",
              )}
            >
              <div className="mb-3 flex items-center gap-2 border-b border-rule pb-3">
                <button
                  className="hidden rounded-lg p-1 text-dim mobile:flex"
                  aria-label="Wróć do listy rozmów"
                  onClick={() => setSelectedId(null)}
                >
                  <ArrowLeft />
                </button>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate">{activeConversation.title}</h2>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto py-2 [scrollbar-width:thin]">
                {status === "CanLoadMore" && (
                  <button
                    className={cn(chip, "mx-auto text-xs")}
                    onClick={() => loadMore(30)}
                  >
                    Załaduj starsze wiadomości
                  </button>
                )}
                {!orderedMessages.length && status !== "LoadingFirstPage" && (
                  <p className="my-auto text-center text-sm text-dim">
                    Napisz pierwszą wiadomość w tej rozmowie.
                  </p>
                )}
                {orderedMessages.map((msg) => (
                  <div
                    key={msg._id}
                    className={cn(
                      "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm wrap-anywhere",
                      msg.isMine
                        ? "ml-auto bg-accent text-on-accent"
                        : "mr-auto border border-rule bg-(--base)/50 text-ink",
                    )}
                  >
                    {!msg.isMine && (
                      <div className="mb-0.5 text-[11px] font-semibold text-dim">
                        {msg.authorName}
                      </div>
                    )}
                    <p className="whitespace-pre-line">{msg.content}</p>
                    <div
                      className={cn(
                        "mt-1 text-right text-[11px]",
                        msg.isMine ? "text-on-accent/75" : "text-dim",
                      )}
                    >
                      {formatTimestamp(msg.createdAt)}
                    </div>
                  </div>
                ))}
              </div>

              <form
                className="mt-3 flex gap-2 border-t border-rule pt-3"
                onSubmit={(e) => void submit(e)}
              >
                <input
                  className={field}
                  placeholder="Napisz wiadomość…"
                  aria-label="Treść wiadomości"
                  maxLength={2000}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className={primaryButton}
                  aria-label="Wyślij"
                >
                  <Send />
                  <span className="mobile:hidden">Wyślij</span>
                </button>
              </form>
            </section>
          )}
        </div>
      )}
    </>
  );
}

function DemoMessagesView() {
  const { clock } = usePortal();
  const [conversations, setConversations] = useState<DemoConversation[]>(
    initialDemoConversations,
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDemoConversations[0]?.id ?? null,
  );
  const [draft, setDraft] = useState("");

  const active =
    conversations.find((c) => c.id === selectedId) ?? conversations[0];

  function openConversation(id: string) {
    setSelectedId(id);
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, unread: false } : conv)),
    );
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!active || !draft.trim()) return;
    const text = draft.trim();
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === active.id
          ? {
              ...conv,
              unread: false,
              messages: [
                ...conv.messages,
                {
                  id: crypto.randomUUID(),
                  authorName: "Ty",
                  isMine: true,
                  content: text,
                  timeLabel: clock,
                },
              ],
            }
          : conv,
      ),
    );
    setDraft("");
  }

  return (
    <>
      <div
        className={cn(
          heading,
          "flex flex-wrap items-center justify-between gap-2",
        )}
      >
        <div>
          <h1>Wiadomości</h1>
          <small>
            Tryb demo · rozmowy przykładowe (zmiany lokalne w sesji)
          </small>
        </div>
      </div>

      <div className="grid min-h-[440px] grid-cols-[minmax(220px,290px)_1fr] gap-4 mobile:block">
        <div
          className={cn(
            "rounded-[20px] border border-rule bg-hover p-2",
            selectedId && "mobile:hidden",
          )}
        >
          {conversations.map((conv) => {
            const last = conv.messages[conv.messages.length - 1];
            return (
              <button
                key={conv.id}
                onClick={() => openConversation(conv.id)}
                className={cn(
                  "mb-1 w-full rounded-2xl px-3 py-3 text-left last:mb-0",
                  conv.id === active?.id && "bg-active text-accent",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <b className="truncate font-semibold">{conv.title}</b>
                    {conv.unread && (
                      <span
                        className="size-2 shrink-0 rounded-full bg-accent"
                        aria-label="Nieprzeczytane"
                      />
                    )}
                  </span>
                  <small className="truncate">{last?.content ?? ""}</small>
                </span>
              </button>
            );
          })}
        </div>

        {active && (
          <section
            className={cn(
              "flex min-h-[440px] flex-col rounded-[20px] border border-rule bg-hover p-4",
              !selectedId && "mobile:hidden",
            )}
          >
            <div className="mb-3 flex items-center gap-2 border-b border-rule pb-3">
              <button
                className="hidden rounded-lg p-1 text-dim mobile:flex"
                aria-label="Wróć do listy rozmów"
                onClick={() => setSelectedId(null)}
              >
                <ArrowLeft />
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="truncate">{active.title}</h2>
                <small>{active.roleLabel}</small>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto py-2 [scrollbar-width:thin]">
              {active.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm wrap-anywhere",
                    msg.isMine
                      ? "ml-auto bg-accent text-on-accent"
                      : "mr-auto border border-rule bg-(--base)/50 text-ink",
                  )}
                >
                  {!msg.isMine && (
                    <div className="mb-0.5 text-[11px] font-semibold text-dim">
                      {msg.authorName}
                    </div>
                  )}
                  <p className="whitespace-pre-line">{msg.content}</p>
                  <div
                    className={cn(
                      "mt-1 text-right text-[11px]",
                      msg.isMine ? "text-on-accent/75" : "text-dim",
                    )}
                  >
                    {msg.timeLabel}
                  </div>
                </div>
              ))}
            </div>

            <form
              className="mt-3 flex gap-2 border-t border-rule pt-3"
              onSubmit={submit}
            >
              <input
                className={field}
                placeholder="Napisz wiadomość w trybie demo…"
                aria-label="Treść wiadomości"
                maxLength={2000}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className={primaryButton}
                aria-label="Wyślij"
              >
                <Send />
                <span className="mobile:hidden">Wyślij</span>
              </button>
            </form>
          </section>
        )}
      </div>
    </>
  );
}

export function MessagesView({
  initialConversation,
}: {
  initialConversation?: string;
}) {
  const { isLive, isDemo } = usePortal();
  if (isDemo) return <DemoMessagesView />;
  if (!isLive) {
    return (
      <>
        <h1 className={heading}>Wiadomości</h1>
        <p className="py-4 text-dim">Wczytywanie…</p>
      </>
    );
  }
  return <LiveMessagesView initialConversation={initialConversation} />;
}
