"use client";

import { portal, panel, brand } from "./portal-styles";
import { PortalField, PortalInput, SubmitButton } from "./portal-form";
import { FieldError } from "./ui/field";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { Eye, EyeOff, Layers, LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { defaultPreferences, type Preferences } from "@/lib/preferences";
import { loginSchema } from "@/lib/schemas/auth";
import { usePreferences } from "./portal-preferences";

const loginFields = [
  {
    name: "email",
    label: "Adres e-mail",
    icon: Mail,
    autoComplete: "username",
    placeholder: "email@student.pl",
  },
  {
    name: "password",
    label: "Hasło",
    icon: LockKeyhole,
    autoComplete: "current-password",
    placeholder: "Wpisz hasło",
  },
] as const;

const unavailable = "Nie udało się zalogować. Spróbuj ponownie za chwilę.";

function PasswordToggle({
  visible,
  onClick,
}: {
  visible: boolean;
  onClick: () => void;
}) {
  const Icon = visible ? EyeOff : Eye;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="absolute right-1 size-auto rounded-full p-3 hover:bg-hover hover:text-dim focus-visible:outline-solid focus-visible:ring-0"
      aria-label={visible ? "Ukryj hasło" : "Pokaż hasło"}
      onClick={onClick}
    >
      <Icon className="size-[19px]" />
    </Button>
  );
}

function CredentialsForm() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: loginSchema },
    onSubmit: async ({ value }) => {
      try {
        const { error } = await authClient.signIn.email(value);
        if (error) {
          setError(
            error.status === 401
              ? "Nieprawidłowy adres e-mail lub hasło."
              : unavailable,
          );
          return;
        }
        setRedirecting(true);
        router.replace("/");
        router.refresh();
      } catch {
        setError(unavailable);
      }
    },
  });

  return (
    <form
      className="mt-[30px] mb-6 grid gap-5 text-left"
      noValidate
      onChange={() => setError("")}
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        void form.handleSubmit();
      }}
    >
      {loginFields.map(
        ({ name, label, icon: Icon, autoComplete, placeholder }) => (
          <form.Field key={name} name={name}>
            {(field) => (
              <PortalField
                name={field.name}
                label={label}
                meta={field.state.meta}
                className="[&_label]:mb-2 [&_label]:font-[650]"
              >
                {(props) => (
                  <div className="relative flex items-center text-dim">
                    <Icon
                      className="pointer-events-none absolute left-[15px]"
                      aria-hidden
                    />
                    <PortalInput
                      {...props}
                      className="border-edge px-[46px] py-[13px] text-[16px] text-ink placeholder:text-dim/80 focus-visible:border-edge md:text-[16px]"
                      type={name === "password" && visible ? "text" : name}
                      autoComplete={autoComplete}
                      placeholder={placeholder}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      required
                    />
                    {name === "password" && (
                      <PasswordToggle
                        visible={visible}
                        onClick={() => setVisible((current) => !current)}
                      />
                    )}
                  </div>
                )}
              </PortalField>
            )}
          </form.Field>
        ),
      )}
      {error && (
        <FieldError className="text-[14px] leading-[1.45]">{error}</FieldError>
      )}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(submitting) => {
          const pending = submitting || redirecting;
          return (
            <SubmitButton
              className="min-h-[50px] text-[16px] font-[750] disabled:cursor-wait disabled:opacity-80"
              disabled={pending}
            >
              {pending ? "Logowanie…" : "Zaloguj się"}
            </SubmitButton>
          );
        }}
      </form.Subscribe>
    </form>
  );
}

export default function LoginForm({
  initialPreferences = defaultPreferences,
}: {
  initialPreferences?: Preferences;
}) {
  const { style, prefs } = usePreferences(initialPreferences);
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
