"use client";

import { portal, panel, brand } from "@/components/shared/portal-styles";
import { cn } from "@/lib/utils";
import { Layers } from "lucide-react";
import { usePreferences } from "@/components/settings/use-preferences";
import { CredentialsForm } from "./credentials-form";

export default function LoginForm() {
  const { style, prefs } = usePreferences();
  return (
    <main
      id="studio"
      className={cn(portal, "grid min-h-dvh place-items-center px-4 py-6")}
      data-light={prefs.light}
      data-wall={prefs.wall}
      style={style}
      lang="pl"
    >
      <section
        className={cn(
          panel,
          "w-full max-w-md px-[clamp(22px,5vw,40px)] py-[clamp(30px,5vw,42px)] text-center [&_[role=alert]]:font-semibold [&_[role=alert]]:text-urgent",
        )}
        aria-labelledby="login-title"
      >
        <div className={cn(brand, "mb-8 justify-center")}>
          <Layers aria-hidden />
          Student Portal
        </div>
        <h1
          className="mb-2 text-[clamp(30px,4vw,36px)] font-[750]"
          id="login-title"
        >
          Witaj ponownie
        </h1>
        <p className="text-[14px] text-dim">
          Zaloguj się do swojego konta studenckiego.
        </p>
        <CredentialsForm />
      </section>
    </main>
  );
}
