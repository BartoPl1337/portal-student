"use client";

import Link from "next/link";
import { PersonalFiles } from "./personal-files";
import {
  heading,
  newsSpacing,
  sectionHeader,
} from "@/components/shared/portal-styles";
import { usePortal } from "@/components/layout/portal-context";
import { MaterialList } from "./material-list";

export default function MaterialsPage() {
  const { user, sessionPending } = usePortal();

  const owner = user?.id ?? "guest";
  return (
    <>
      <h1 className={heading}>Pliki</h1>
      {sessionPending ? (
        <p role="status">Wczytywanie plików…</p>
      ) : (
        <>
          <PersonalFiles key={owner} owner={owner} />
          <section className={newsSpacing}>
            <div className={sectionHeader}>
              <h2>Ulubione z pokoi</h2>
              <Link
                className="rounded-lg px-2 py-2 text-sm text-accent"
                href="/courses"
              >
                Przejdź do pokoi
              </Link>
            </div>
            <MaterialList />
          </section>
        </>
      )}
    </>
  );
}
