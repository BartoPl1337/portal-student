"use client";

import { useMutation, usePaginatedQuery } from "convex/react";
import { ConvexError } from "convex/values";
import {
  Eye,
  EyeOff,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  chip,
  field,
  heading,
  iconButton,
  primaryButton,
  row,
} from "@/components/portal-styles";
import { endDemoSession } from "@/lib/demo-mode";
import { usePortal } from "@/components/sidebar-wrapper";

type PortalRole = "student" | "teacher" | "admin";

const roleLabels: Record<PortalRole, string> = {
  student: "Student",
  teacher: "Prowadzący",
  admin: "Administrator",
};

function generateTemporaryPassword(): string {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  const bytes = new Uint32Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join(
    "",
  );
}

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ConvexError) {
    const data = error.data as { message?: unknown } | string | undefined;
    if (typeof data === "string") return data;
    if (data && typeof data.message === "string") return data.message;
  }
  return fallback;
}

function EditProfileForm({
  initialFaculty,
  initialGroup,
  initialYear,
  onDone,
}: {
  initialFaculty: string;
  initialGroup: string | null;
  initialYear: number | null;
  onDone: () => void;
}) {
  const updateProfile = useMutation(api.profiles.updateProfile);
  const [faculty, setFaculty] = useState(initialFaculty);
  const [group, setGroup] = useState(initialGroup ?? "");
  const [studyYear, setStudyYear] = useState(
    initialYear !== null ? String(initialYear) : "",
  );
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await updateProfile({
        faculty: faculty.trim(),
        group: group.trim() || undefined,
        studyYear: studyYear.trim() ? Number(studyYear) : undefined,
      });
      toast.success("Zapisano dane profilu.");
      onDone();
    } catch (error) {
      toast.error(
        extractErrorMessage(error, "Nie udało się zapisać zmian profilu."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Wydział
        <input
          required
          maxLength={120}
          className={`${field} mt-1`}
          value={faculty}
          onChange={(e) => setFaculty(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Grupa
        <input
          maxLength={60}
          className={`${field} mt-1`}
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Rok studiów
        <input
          type="number"
          min={1}
          max={10}
          className={`${field} mt-1`}
          value={studyYear}
          onChange={(e) => setStudyYear(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Zapisywanie…" : "Zapisz zmiany"}
      </button>
    </form>
  );
}

function CreateAccountForm({ onDone }: { onDone: () => void }) {
  const createAccount = useMutation(api.users.createAccountByAdmin);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<PortalRole>("student");
  const [faculty, setFaculty] = useState("");
  const [group, setGroup] = useState("");
  const [studyYear, setStudyYear] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await createAccount({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        faculty: faculty.trim() || undefined,
        group: group.trim() || undefined,
        studyYear: studyYear.trim() ? Number(studyYear) : undefined,
      });
      toast.success(`Utworzono konto (${roleLabels[role]}).`);
      onDone();
    } catch (error) {
      toast.error(extractErrorMessage(error, "Nie udało się utworzyć konta."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <label className="text-sm">
        Imię i nazwisko
        <input
          autoFocus
          required
          maxLength={120}
          className={`${field} mt-1`}
          placeholder="Np. Anna Nowak"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Adres e-mail
        <input
          required
          type="email"
          maxLength={254}
          className={`${field} mt-1`}
          placeholder="anna.nowak@uczelnia.pl"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <div className="text-sm">
        <label htmlFor="new-account-password">
          Hasło tymczasowe (min. 8 znaków)
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="new-account-password"
            required
            minLength={8}
            maxLength={128}
            type={showPassword ? "text" : "password"}
            className={`${field} flex-1`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className={cn(iconButton, "border border-rule bg-hover px-2.5")}
            aria-label={showPassword ? "Ukryj hasło" : "Pokaż hasło"}
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
          <button
            type="button"
            className={cn(chip, "px-3 py-2 text-xs")}
            onClick={() => {
              setPassword(generateTemporaryPassword());
              setShowPassword(true);
            }}
          >
            <RefreshCw className="size-3.5" />
            Generuj
          </button>
        </div>
      </div>
      <label className="text-sm">
        Rola
        <select
          className={`${field} mt-1`}
          value={role}
          onChange={(e) => setRole(e.target.value as PortalRole)}
        >
          <option value="student">Student</option>
          <option value="teacher">Prowadzący</option>
          <option value="admin">Administrator</option>
        </select>
      </label>
      <label className="text-sm">
        Wydział (opcjonalnie)
        <input
          maxLength={120}
          className={`${field} mt-1`}
          placeholder="Np. Wydział Matematyki i Informatyki"
          value={faculty}
          onChange={(e) => setFaculty(e.target.value)}
        />
      </label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="text-sm">
          Grupa (opcjonalnie)
          <input
            maxLength={60}
            className={`${field} mt-1`}
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Rok studiów (opcjonalnie)
          <input
            type="number"
            min={1}
            max={10}
            className={`${field} mt-1`}
            value={studyYear}
            onChange={(e) => setStudyYear(e.target.value)}
          />
        </label>
      </div>
      <small>
        Nowe konto nie jest automatycznie zapisywane na żadne przedmioty.
      </small>
      <button type="submit" disabled={busy} className={primaryButton}>
        <UserPlus />
        {busy ? "Tworzenie konta…" : "Utwórz konto"}
      </button>
    </form>
  );
}

function EditUserByAdminForm({
  targetUserId,
  userName,
  initialFaculty,
  initialGroup,
  initialYear,
  onDone,
}: {
  targetUserId: string;
  userName: string;
  initialFaculty: string;
  initialGroup: string | null;
  initialYear: number | null;
  onDone: () => void;
}) {
  const updateUserProfile = useMutation(api.users.updateUserProfileByAdmin);
  const [faculty, setFaculty] = useState(initialFaculty);
  const [group, setGroup] = useState(initialGroup ?? "");
  const [studyYear, setStudyYear] = useState(
    initialYear !== null ? String(initialYear) : "",
  );
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await updateUserProfile({
        targetUserId,
        faculty: faculty.trim(),
        group: group.trim() || undefined,
        studyYear: studyYear.trim() ? Number(studyYear) : undefined,
      });
      toast.success(`Zaktualizowano profil użytkownika ${userName}.`);
      onDone();
    } catch (error) {
      toast.error(
        extractErrorMessage(error, "Nie udało się zapisać danych profilu."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
      <small>Użytkownik: {userName}</small>
      <label className="text-sm">
        Wydział
        <input
          required
          maxLength={120}
          className={`${field} mt-1`}
          value={faculty}
          onChange={(e) => setFaculty(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Grupa
        <input
          maxLength={60}
          className={`${field} mt-1`}
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Rok studiów
        <input
          type="number"
          min={1}
          max={10}
          className={`${field} mt-1`}
          value={studyYear}
          onChange={(e) => setStudyYear(e.target.value)}
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Zapisywanie…" : "Zapisz zmiany"}
      </button>
    </form>
  );
}

function AdminUsersPanel({ currentUserId }: { currentUserId: string }) {
  const { open } = usePortal();
  const [roleFilter, setRoleFilter] = useState<PortalRole | undefined>();
  const [search, setSearch] = useState("");
  const { results, status, loadMore } = usePaginatedQuery(
    api.users.listUsers,
    { role: roleFilter },
    { initialNumItems: 30 },
  );
  const updateUserRole = useMutation(api.users.updateUserRole);
  const [busyId, setBusyId] = useState<string | null>(null);

  const term = search.trim().toLocaleLowerCase("pl-PL");
  const filteredUsers = results.filter(
    (entry) =>
      !term ||
      `${entry.name} ${entry.email} ${entry.faculty}`
        .toLocaleLowerCase("pl-PL")
        .includes(term),
  );

  return (
    <section className="mt-6 rounded-[22px] border border-rule bg-hover p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <Users className="text-accent" />
          <h2>Zarządzanie kontami (RBAC)</h2>
        </div>
        <button
          className={primaryButton}
          onClick={() =>
            open({
              title: "Nowe konto użytkownika",
              body: <CreateAccountForm onDone={() => open(null)} />,
            })
          }
        >
          <UserPlus />
          Nowe konto
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-rule bg-(--base)/40 px-3 focus-within:border-accent">
          <Search className="size-4 text-dim" />
          <input
            type="search"
            aria-label="Szukaj konta"
            placeholder="Szukaj po nazwisku, e-mailu lub wydziale…"
            className="min-w-0 flex-1 py-2 text-sm text-ink placeholder:text-dim"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              [undefined, "Wszystkie"],
              ["student", "Studenci"],
              ["teacher", "Prowadzący"],
              ["admin", "Administratorzy"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              className={cn(
                chip,
                "px-3 py-1.5 text-xs",
                roleFilter === value &&
                  "bg-accent text-on-accent hover:bg-accent",
              )}
              onClick={() => setRoleFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {status === "LoadingFirstPage" ? (
        <p className="text-sm text-dim">Wczytywanie listy użytkowników…</p>
      ) : !filteredUsers.length ? (
        <p className="text-sm text-dim">Brak kont spełniających kryteria.</p>
      ) : (
        <>
          <ul className="divide-y divide-rule">
            {filteredUsers.map((entry) => {
              const isSelf = entry.userId === currentUserId;
              const details = [
                entry.email || "Brak e-maila",
                entry.faculty || null,
                entry.group,
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <li
                  key={entry.profileId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <b className="font-[590]">
                      {entry.name} {isSelf && "(Ty)"}
                    </b>
                    <small>{details}</small>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className={cn(
                        iconButton,
                        "size-9 text-dim hover:text-ink",
                      )}
                      aria-label={`Edytuj profil ${entry.name}`}
                      title="Edytuj profil"
                      onClick={() =>
                        open({
                          title: "Edytuj profil użytkownika",
                          body: (
                            <EditUserByAdminForm
                              targetUserId={entry.userId}
                              userName={entry.name}
                              initialFaculty={entry.faculty}
                              initialGroup={entry.group}
                              initialYear={entry.studyYear}
                              onDone={() => open(null)}
                            />
                          ),
                        })
                      }
                    >
                      <Pencil className="size-4" />
                    </button>
                    <select
                      aria-label={`Rola użytkownika ${entry.name}`}
                      disabled={busyId === entry.userId || isSelf}
                      className={`${field} w-auto py-2 text-sm disabled:opacity-60`}
                      value={entry.role}
                      onChange={async (e) => {
                        const nextRole = e.target.value as PortalRole;
                        const wasManager =
                          entry.role === "teacher" || entry.role === "admin";
                        setBusyId(entry.userId);
                        try {
                          await updateUserRole({
                            targetUserId: entry.userId,
                            role: nextRole,
                          });
                          toast.success(
                            wasManager && nextRole === "student"
                              ? `Zmieniono rolę ${entry.name} na Student i przekazano prowadzone przedmioty administratorowi.`
                              : `Zmieniono rolę użytkownika ${entry.name} na ${roleLabels[nextRole]}.`,
                          );
                        } catch (error) {
                          toast.error(
                            extractErrorMessage(
                              error,
                              "Nie udało się zmienić roli użytkownika.",
                            ),
                          );
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Prowadzący</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                </li>
              );
            })}
          </ul>
          {status === "CanLoadMore" && (
            <div className="mt-3 flex justify-center">
              <button
                className={cn(chip, "px-3 py-1.5 text-xs")}
                onClick={() => loadMore(30)}
              >
                Załaduj więcej kont
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function ProfileView() {
  const router = useRouter();
  const { profile, isLive, isDemo, open } = usePortal();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    if (isDemo) {
      endDemoSession();
      router.replace("/login");
      router.refresh();
      return;
    }
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/login");
            router.refresh();
          },
          onError: () => {
            setSigningOut(false);
            toast.error("Nie udało się wylogować.");
          },
        },
      });
    } catch {
      setSigningOut(false);
      toast.error("Nie udało się wylogować.");
    }
  }

  if (!profile) {
    return (
      <>
        <h1 className={heading}>Mój profil</h1>
        <p className="py-4 text-dim">Wczytywanie profilu…</p>
      </>
    );
  }

  const profileMeta = [
    profile.email,
    profile.faculty || null,
    profile.group,
    profile.studyYear ? `Rok ${profile.studyYear}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <h1 className={heading}>Mój profil</h1>
      <div className="mb-5 rounded-[22px] border border-rule bg-hover p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2>{profile.name}</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-active px-2.5 py-1 text-xs font-semibold text-accent">
            <ShieldCheck className="size-3.5" />
            {roleLabels[profile.role]}
          </span>
        </div>
        <small className="mt-1">{profileMeta}</small>
        {isLive && (
          <div className="mt-4">
            <button
              className={chip}
              onClick={() =>
                open({
                  title: "Edytuj profil",
                  body: (
                    <EditProfileForm
                      initialFaculty={profile.faculty}
                      initialGroup={profile.group}
                      initialYear={profile.studyYear}
                      onDone={() => open(null)}
                    />
                  ),
                })
              }
            >
              <Pencil />
              Edytuj dane profilu
            </button>
          </div>
        )}
      </div>

      <Link className={row} href="/settings">
        <SlidersHorizontal />
        Ustawienia wyglądu i nawigacji
      </Link>
      <button
        className={row}
        disabled={signingOut}
        onClick={() => void handleSignOut()}
      >
        <LogOut />
        {isDemo
          ? "Zakończ tryb demo"
          : signingOut
            ? "Wylogowywanie…"
            : "Wyloguj się"}
      </button>
      {isLive && profile.role === "admin" && (
        <AdminUsersPanel currentUserId={profile.userId} />
      )}
    </>
  );
}
