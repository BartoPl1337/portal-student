"use client";

import { useMutation, useQuery } from "convex/react";
import {
  LogIn,
  LogOut,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import {
  chip,
  field,
  heading,
  primaryButton,
  row,
} from "@/components/portal-styles";
import { usePortal } from "@/components/sidebar-wrapper";

const roleLabels = {
  student: "Student",
  teacher: "Prowadzący",
  admin: "Administrator",
} as const;

function EditProfileForm({
  initialFaculty,
  initialGroup,
  initialYear,
  onDone,
}: {
  initialFaculty: string;
  initialGroup: string;
  initialYear: number;
  onDone: () => void;
}) {
  const updateProfile = useMutation(api.profiles.updateProfile);
  const [faculty, setFaculty] = useState(initialFaculty);
  const [group, setGroup] = useState(initialGroup);
  const [studyYear, setStudyYear] = useState(String(initialYear));
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await updateProfile({
        faculty: faculty.trim(),
        group: group.trim() || undefined,
        studyYear: Number(studyYear) || undefined,
      });
      toast.success("Zapisano dane profilu.");
      onDone();
    } catch {
      toast.error("Nie udało się zapisać zmian profilu.");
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

function AdminUsersPanel({ currentUserId }: { currentUserId: string }) {
  const users = useQuery(api.users.listUsers, {});
  const updateUserRole = useMutation(api.users.updateUserRole);
  const [busyId, setBusyId] = useState<string | null>(null);

  return (
    <section className="mt-6 rounded-[22px] border border-rule bg-hover p-5">
      <div className="mb-3 flex items-center gap-2.5">
        <Users className="text-accent" />
        <h2>Zarządzanie kontami (RBAC)</h2>
      </div>
      {!users ? (
        <p className="text-sm text-dim">Wczytywanie listy użytkowników…</p>
      ) : (
        <ul className="divide-y divide-rule">
          {users.map((entry) => {
            const isSelf = entry.userId === currentUserId;
            return (
              <li
                key={entry.profileId}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <b className="font-[590]">
                    {entry.name} {isSelf && "(Ty)"}
                  </b>
                  <small>
                    {entry.email || "Brak e-maila"} · {entry.faculty}
                  </small>
                </div>
                <select
                  aria-label={`Rola użytkownika ${entry.name}`}
                  disabled={busyId === entry.userId || isSelf}
                  className={`${field} w-auto py-2 text-sm disabled:opacity-60`}
                  value={entry.role}
                  onChange={async (e) => {
                    const nextRole = e.target.value as
                      | "student"
                      | "teacher"
                      | "admin";
                    setBusyId(entry.userId);
                    try {
                      await updateUserRole({
                        targetUserId: entry.userId,
                        role: nextRole,
                      });
                      toast.success(
                        `Zmieniono rolę użytkownika ${entry.name} na ${roleLabels[nextRole]}.`,
                      );
                    } catch {
                      toast.error("Nie udało się zmienić roli użytkownika.");
                    } finally {
                      setBusyId(null);
                    }
                  }}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Prowadzący</option>
                  <option value="admin">Administrator</option>
                </select>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function ProfileView() {
  const router = useRouter();
  const { user, profile, isDemo, isLive, open } = usePortal();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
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

  return (
    <>
      <h1 className={heading}>Mój profil</h1>
      <div className="mb-5 rounded-[22px] border border-rule bg-hover p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2>{profile?.name || user?.name || "Tryb demo (Gość)"}</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-active px-2.5 py-1 text-xs font-semibold text-accent">
            <ShieldCheck className="size-3.5" />
            {profile ? roleLabels[profile.role] : "Podgląd demo"}
          </span>
        </div>
        <small className="mt-1">
          {profile
            ? `${profile.email} · ${profile.faculty} · ${profile.group}`
            : user?.email ||
              "Korzystasz z portalu w trybie demo bez logowania. Zaloguj się, aby synchronizować dane w chmurze."}
        </small>
        {profile && (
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
      {user || !isDemo ? (
        <button
          className={row}
          disabled={signingOut}
          onClick={() => void handleSignOut()}
        >
          <LogOut />
          {signingOut ? "Wylogowywanie…" : "Wyloguj się"}
        </button>
      ) : (
        <Link className={row} href="/login">
          <LogIn />
          Zaloguj się do konta studenckiego
        </Link>
      )}
      {isLive && profile?.role === "admin" && (
        <AdminUsersPanel currentUserId={profile.userId} />
      )}
    </>
  );
}
