"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import {
  ArrowLeft,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatTimestamp } from "@/lib/date-time";
import { cn } from "@/lib/utils";
import { initialDemoForumThreads, type DemoForumThread } from "./portal-data";
import {
  chip,
  field,
  heading,
  iconButton,
  primaryButton,
  row,
} from "./portal-styles";
import { usePortal } from "./sidebar-wrapper";

function CreateLiveThreadForm({
  courses,
  onCreated,
}: {
  courses: Array<{ _id: Id<"courses">; shortName: string }>;
  onCreated: (threadId: Id<"forumPosts">) => void;
}) {
  const createPost = useMutation(api.forum.createPost);
  const [title, setTitle] = useState("");
  const [courseId, setCourseId] = useState<string>("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("Podaj tytuł i treść wątku.");
      return;
    }
    setBusy(true);
    try {
      const tags = tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const id = await createPost({
        title: title.trim(),
        content: content.trim(),
        courseId: courseId ? (courseId as Id<"courses">) : undefined,
        tags,
      });
      toast.success("Dodano nowy wątek.");
      onCreated(id);
    } catch {
      toast.error("Nie udało się utworzyć wątku.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Tytuł wątku
        <input
          autoFocus
          required
          maxLength={140}
          className={`${field} mt-1`}
          placeholder="Np. Pytanie do zadania 3"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Przedmiot (opcjonalnie)
        <select
          className={`${field} mt-1`}
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
        >
          <option value="">Ogólne</option>
          {courses.map((course) => (
            <option key={course._id} value={course._id}>
              {course.shortName}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Tagi (oddzielone przecinkiem)
        <input
          maxLength={120}
          className={`${field} mt-1`}
          placeholder="Np. Kolokwium, Wykład 6"
          value={tagsRaw}
          onChange={(e) => setTagsRaw(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Treść
        <textarea
          required
          rows={4}
          maxLength={4000}
          className={`${field} mt-1`}
          placeholder="Opisz pytanie lub temat dyskusji…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Publikowanie…" : "Opublikuj wątek"}
      </button>
    </form>
  );
}

function LiveThreadDetail({
  threadId,
  onBack,
}: {
  threadId: Id<"forumPosts">;
  onBack: () => void;
}) {
  const data = useQuery(api.forum.getThreadWithReplies, { threadId });
  const {
    results: replies,
    status: repliesStatus,
    loadMore: loadMoreReplies,
  } = usePaginatedQuery(
    api.forum.listReplies,
    { threadId },
    { initialNumItems: 30 },
  );
  const createPost = useMutation(api.forum.createPost);
  const deletePost = useMutation(api.forum.deletePost);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  if (!data) {
    return <p className="py-4 text-dim">Wczytywanie wątku…</p>;
  }

  const { thread } = data;

  async function submitReply(event: React.FormEvent) {
    event.preventDefault();
    if (!replyText.trim() || sending) return;
    setSending(true);
    try {
      await createPost({
        parentPostId: thread._id,
        title: `Re: ${thread.title}`,
        content: replyText.trim(),
      });
      setReplyText("");
    } catch {
      toast.error("Nie udało się dodać odpowiedzi.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        onClick={onBack}
        className="mb-3 w-fit rounded-lg py-1 text-[13px] text-dim hover:text-ink [&_svg]:size-4"
      >
        <ArrowLeft />
        Wszystkie wątki
      </button>

      <article className="mb-5 rounded-[20px] border border-rule bg-hover p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] leading-tight mobile:text-[20px]">
              {thread.title}
            </h1>
            <small className="mt-1">
              {thread.authorName}
              {thread.courseName ? ` · ${thread.courseName}` : ""} ·{" "}
              {formatTimestamp(thread.createdAt)}
            </small>
          </div>
          {thread.canDelete && (
            <button
              className={cn(iconButton, "text-dim hover:text-urgent")}
              aria-label="Usuń wątek"
              onClick={async () => {
                try {
                  await deletePost({ postId: thread._id });
                  toast.success("Usunięto wątek.");
                  onBack();
                } catch {
                  toast.error("Nie udało się usunąć wątku.");
                }
              }}
            >
              <Trash2 />
            </button>
          )}
        </div>
        {thread.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {thread.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-active px-2.5 py-0.5 text-xs font-medium text-accent"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
        <p className="mt-4 max-w-prose whitespace-pre-line">{thread.content}</p>
      </article>

      <h2 className="mb-2">Odpowiedzi ({thread.replyCount})</h2>
      <div className="mb-4 space-y-2.5">
        {!replies.length && repliesStatus !== "LoadingFirstPage" && (
          <p className="py-2 text-sm text-dim">
            Brak odpowiedzi. Dodaj pierwszą poniżej!
          </p>
        )}
        {replies.map((reply) => (
          <div
            key={reply._id}
            className="rounded-2xl border border-rule bg-hover p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <small className="mt-0">
                <b className="text-ink">{reply.authorName}</b> ·{" "}
                {formatTimestamp(reply.createdAt)}
              </small>
              {reply.canDelete && (
                <button
                  className={cn(iconButton, "p-1 text-dim hover:text-urgent")}
                  aria-label="Usuń odpowiedź"
                  onClick={() => {
                    void deletePost({ postId: reply._id })
                      .then(() => toast.success("Usunięto odpowiedź."))
                      .catch(() => toast.error("Nie udało się usunąć wpisu."));
                  }}
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            <p className="mt-2 whitespace-pre-line text-sm">{reply.content}</p>
          </div>
        ))}
        {repliesStatus === "CanLoadMore" && (
          <div className="flex justify-center pt-1">
            <button
              className={cn(chip, "px-3 py-1.5 text-xs")}
              onClick={() => loadMoreReplies(30)}
            >
              Załaduj więcej odpowiedzi
            </button>
          </div>
        )}
      </div>

      <form
        className="flex flex-col gap-2.5"
        onSubmit={(e) => void submitReply(e)}
      >
        <textarea
          rows={3}
          maxLength={4000}
          className={field}
          placeholder="Napisz odpowiedź…"
          aria-label="Treść odpowiedzi"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending || !replyText.trim()}
            className={primaryButton}
          >
            <Send />
            {sending ? "Wysyłanie…" : "Dodaj odpowiedź"}
          </button>
        </div>
      </form>
    </>
  );
}

function LiveForumView({ initialThread }: { initialThread?: string }) {
  const { open } = usePortal();
  const [courseFilter, setCourseFilter] = useState<Id<"courses"> | undefined>();
  const [selectedThreadId, setSelectedThreadId] =
    useState<Id<"forumPosts"> | null>(
      (initialThread as Id<"forumPosts"> | undefined) ?? null,
    );
  const [query, setQuery] = useState("");

  const coursesData = useQuery(api.courses.listMyCourses, {});
  const {
    results: threads,
    status: threadsStatus,
    loadMore: loadMoreThreads,
  } = usePaginatedQuery(
    api.forum.listThreads,
    { courseId: courseFilter },
    { initialNumItems: 25 },
  );

  if (selectedThreadId) {
    return (
      <LiveThreadDetail
        threadId={selectedThreadId}
        onBack={() => setSelectedThreadId(null)}
      />
    );
  }

  const term = query.trim().toLocaleLowerCase("pl-PL");
  const filtered = threads.filter(
    (item) =>
      !term ||
      `${item.title} ${item.content} ${item.tags.join(" ")}`
        .toLocaleLowerCase("pl-PL")
        .includes(term),
  );

  return (
    <>
      <div className={cn(heading, "flex items-center justify-between gap-2.5")}>
        <h1>Forum</h1>
        <button
          className={primaryButton}
          onClick={() =>
            open({
              title: "Nowy wątek",
              body: (
                <CreateLiveThreadForm
                  courses={coursesData?.courses ?? []}
                  onCreated={(id) => {
                    open(null);
                    setSelectedThreadId(id);
                  }}
                />
              ),
            })
          }
        >
          <Plus />
          <span className="mobile:hidden">Nowy wątek</span>
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-rule bg-hover px-3 focus-within:border-accent">
          <Search className="size-[17px] text-dim" />
          <input
            type="search"
            aria-label="Szukaj na forum"
            placeholder="Szukaj wątków…"
            className="min-w-0 flex-1 py-2.5 text-sm text-ink placeholder:text-dim"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            className={cn(
              chip,
              "px-3 py-1.5 text-xs",
              !courseFilter && "bg-accent text-on-accent hover:bg-accent",
            )}
            onClick={() => setCourseFilter(undefined)}
          >
            Wszystkie
          </button>
          {(coursesData?.courses ?? []).slice(0, 4).map((course) => (
            <button
              key={course._id}
              className={cn(
                chip,
                "px-3 py-1.5 text-xs",
                courseFilter === course._id &&
                  "bg-accent text-on-accent hover:bg-accent",
              )}
              onClick={() => setCourseFilter(course._id)}
            >
              {course.shortName}
            </button>
          ))}
        </div>
      </div>

      {threadsStatus === "LoadingFirstPage" ? (
        <p className="py-4 text-dim">Wczytywanie wątków…</p>
      ) : !filtered.length ? (
        <p className="py-4 text-dim">Brak wątków spełniających kryteria.</p>
      ) : (
        <div>
          {filtered.map((thread) => (
            <button
              key={thread._id}
              className={cn(row, "items-start justify-between")}
              onClick={() => setSelectedThreadId(thread._id)}
            >
              <span className="min-w-0 flex-1">
                <b>{thread.title}</b>
                <small>
                  {thread.authorName}
                  {thread.courseName ? ` · ${thread.courseName}` : ""} ·{" "}
                  {formatTimestamp(thread.createdAt)}
                </small>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 text-xs text-accent">
                <MessageSquare className="size-4" />
                {thread.replyCount}
              </span>
            </button>
          ))}
          {threadsStatus === "CanLoadMore" && (
            <div className="mt-3 flex justify-center">
              <button
                className={cn(chip, "px-3 py-1.5 text-xs")}
                onClick={() => loadMoreThreads(25)}
              >
                Załaduj starsze wątki
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function DemoCreateThreadForm({
  onSubmit,
}: {
  onSubmit: (data: {
    title: string;
    courseName: string;
    content: string;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [courseName, setCourseName] = useState("Algorytmy");
  const [content, setContent] = useState("");

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim() || !content.trim()) {
          toast.error("Podaj tytuł i treść wątku.");
          return;
        }
        onSubmit({
          title: title.trim(),
          courseName,
          content: content.trim(),
        });
      }}
    >
      <label className="text-sm">
        Tytuł wątku
        <input
          autoFocus
          required
          maxLength={140}
          className={`${field} mt-1`}
          placeholder="Np. Pytanie do projektu nr 2"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Przedmiot
        <select
          className={`${field} mt-1`}
          value={courseName}
          onChange={(e) => setCourseName(e.target.value)}
        >
          {["Algorytmy", "Bazy danych", "Analiza mat.", "Ogólne"].map(
            (name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ),
          )}
        </select>
      </label>
      <label className="text-sm">
        Treść
        <textarea
          required
          rows={4}
          maxLength={4000}
          className={`${field} mt-1`}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </label>
      <small>Tryb demo · wątek widoczny do odświeżenia strony.</small>
      <button type="submit" className={primaryButton}>
        Opublikuj wątek
      </button>
    </form>
  );
}

function DemoForumView() {
  const { open, clock } = usePortal();
  const [threads, setThreads] = useState<DemoForumThread[]>(
    initialDemoForumThreads,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [courseFilter, setCourseFilter] = useState<string>("Wszystkie");
  const [query, setQuery] = useState("");
  const [replyText, setReplyText] = useState("");

  const active = threads.find((t) => t.id === selectedId);

  if (active) {
    return (
      <>
        <button
          onClick={() => setSelectedId(null)}
          className="mb-3 w-fit rounded-lg py-1 text-[13px] text-dim hover:text-ink [&_svg]:size-4"
        >
          <ArrowLeft />
          Wszystkie wątki
        </button>

        <article className="mb-5 rounded-[20px] border border-rule bg-hover p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-[24px] leading-tight mobile:text-[20px]">
                {active.title}
              </h1>
              <small className="mt-1">
                {active.authorName} · {active.courseName} ·{" "}
                {active.createdLabel}
              </small>
            </div>
            {active.isMine && (
              <button
                className={cn(iconButton, "text-dim hover:text-urgent")}
                aria-label="Usuń wątek"
                onClick={() => {
                  setThreads((prev) => prev.filter((t) => t.id !== active.id));
                  setSelectedId(null);
                }}
              >
                <Trash2 />
              </button>
            )}
          </div>
          <p className="mt-4 max-w-prose whitespace-pre-line">
            {active.content}
          </p>
        </article>

        <h2 className="mb-2">Odpowiedzi ({active.replies.length})</h2>
        <div className="mb-4 space-y-2.5">
          {active.replies.map((reply) => (
            <div
              key={reply.id}
              className="rounded-2xl border border-rule bg-hover p-4"
            >
              <small className="mt-0">
                <b className="text-ink">{reply.authorName}</b> ·{" "}
                {reply.createdLabel}
              </small>
              <p className="mt-2 whitespace-pre-line text-sm">
                {reply.content}
              </p>
            </div>
          ))}
        </div>

        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!replyText.trim()) return;
            setThreads((prev) =>
              prev.map((thread) =>
                thread.id === active.id
                  ? {
                      ...thread,
                      replies: [
                        ...thread.replies,
                        {
                          id: crypto.randomUUID(),
                          authorName: "Ty (Demo)",
                          content: replyText.trim(),
                          createdLabel: `Dzisiaj, ${clock}`,
                          isMine: true,
                        },
                      ],
                    }
                  : thread,
              ),
            );
            setReplyText("");
          }}
        >
          <textarea
            rows={3}
            maxLength={4000}
            className={field}
            placeholder="Napisz odpowiedź w trybie demo…"
            aria-label="Treść odpowiedzi"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!replyText.trim()}
              className={primaryButton}
            >
              <Send />
              Dodaj odpowiedź
            </button>
          </div>
        </form>
      </>
    );
  }

  const term = query.trim().toLocaleLowerCase("pl-PL");
  const filtered = threads.filter(
    (item) =>
      (courseFilter === "Wszystkie" || item.courseName === courseFilter) &&
      (!term ||
        `${item.title} ${item.content} ${item.tags.join(" ")}`
          .toLocaleLowerCase("pl-PL")
          .includes(term)),
  );

  return (
    <>
      <div className={cn(heading, "flex items-center justify-between gap-2.5")}>
        <div>
          <h1>Forum</h1>
          <small>
            Tryb demo · dyskusje studenckie (zmiany lokalne w sesji)
          </small>
        </div>
        <button
          className={primaryButton}
          onClick={() =>
            open({
              title: "Nowy wątek",
              body: (
                <DemoCreateThreadForm
                  onSubmit={({ title, courseName, content }) => {
                    const id = crypto.randomUUID();
                    setThreads((prev) => [
                      {
                        id,
                        title,
                        content,
                        courseName,
                        tags: [courseName],
                        authorName: "Ty (Demo)",
                        createdLabel: `Dzisiaj, ${clock}`,
                        isMine: true,
                        replies: [],
                      },
                      ...prev,
                    ]);
                    open(null);
                    setSelectedId(id);
                  }}
                />
              ),
            })
          }
        >
          <Plus />
          <span className="mobile:hidden">Nowy wątek</span>
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-rule bg-hover px-3 focus-within:border-accent">
          <Search className="size-[17px] text-dim" />
          <input
            type="search"
            aria-label="Szukaj na forum"
            placeholder="Szukaj wątków…"
            className="min-w-0 flex-1 py-2.5 text-sm text-ink placeholder:text-dim"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {["Wszystkie", "Algorytmy", "Bazy danych", "Analiza mat."].map(
            (name) => (
              <button
                key={name}
                className={cn(
                  chip,
                  "px-3 py-1.5 text-xs",
                  courseFilter === name &&
                    "bg-accent text-on-accent hover:bg-accent",
                )}
                onClick={() => setCourseFilter(name)}
              >
                {name}
              </button>
            ),
          )}
        </div>
      </div>

      {!filtered.length ? (
        <p className="py-4 text-dim">Brak wątków spełniających kryteria.</p>
      ) : (
        <div>
          {filtered.map((thread) => (
            <button
              key={thread.id}
              className={cn(row, "items-start justify-between")}
              onClick={() => setSelectedId(thread.id)}
            >
              <span className="min-w-0 flex-1">
                <b>{thread.title}</b>
                <small>
                  {thread.authorName} · {thread.courseName} ·{" "}
                  {thread.createdLabel}
                </small>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 text-xs text-accent">
                <MessageSquare className="size-4" />
                {thread.replies.length}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function ForumView({ initialThread }: { initialThread?: string }) {
  const { isLive, isDemo } = usePortal();
  if (isDemo) return <DemoForumView />;
  if (!isLive) {
    return (
      <>
        <h1 className={heading}>Forum</h1>
        <p className="py-4 text-dim">Wczytywanie…</p>
      </>
    );
  }
  return <LiveForumView initialThread={initialThread} />;
}
