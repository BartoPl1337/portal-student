"use client";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { usePortal } from "@/components/layout/portal-context";
import { heading, row } from "@/components/shared/portal-styles";

export default function ProfilePage() {
  const { user } = usePortal();

  return (
    <>
      <h1 className={heading}>Mój profil</h1>
      <h2>{user?.name || "Jan Kowalski"}</h2>
      <small>{user?.email || "Informatyka · Grupa 2"}</small>
      <Link className={row} href="/settings">
        Ustawienia
      </Link>
      {user ? (
        <Button
          variant="row"

          onClick={() =>
            authClient.signOut({
              fetchOptions: {
                onSuccess: () => window.location.assign("/login"),
              },
            })
          }
        >
          <LogOut />
          Wyloguj się
        </Button>
      ) : (
        <Link className={row} href="/login">
          Zaloguj się
        </Link>
      )}
    </>
  );
}
