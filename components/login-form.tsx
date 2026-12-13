"use client";

import {
  portal,
  panel,
  brand,
  primaryButton,
  field as inputStyles,
} from "./portal-styles";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Eye, EyeOff, Layers, LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { usePreferences } from "./portal-preferences";

const formSchema = z.object({
  email: z.email("Podaj poprawny adres e-mail."),
  password: z.string().min(8, "Hasło musi mieć co najmniej 8 znaków."),
});

export default function LoginForm() {
  const { style, prefs } = usePreferences();
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: { onSubmit: formSchema },
    onSubmit: async ({ value }) => {
      const unavailable =
        "Nie udało się zalogować. Spróbuj ponownie za chwilę.";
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
      } catch {
        setError(unavailable);
      }
    },
  });

  return (
    <main
      id="studio"
      className={cn(portal, "grid min-h-dvh place-items-center px-4 py-6")}
      data-wall={prefs.wall}
      style={style}
      lang="pl"
    >
      <section
        className={cn(
          panel,
          "w-full max-w-md px-[clamp(22px,5vw,40px)] py-[clamp(30px,5vw,42px)] text-center [&_[role=alert]]:font-semibold [&_[role=alert]]:text-[#ffcebf]",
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
          {(["email", "password"] as const).map((name) => {
            const password = name === "password";
            const Icon = password ? LockKeyhole : Mail;
            return (
              <form.Field key={name} name={name}>
                {(field) => {
                  const message = field.state.meta.errors[0]?.message;
                  return (
                    <div>
                      <label
                        className="mb-2 block text-[14px] font-[650]"
                        htmlFor={name}
                      >
                        {password ? "Hasło" : "Adres e-mail"}
                      </label>
                      <div className="relative flex items-center text-dim">
                        <Icon
                          className="pointer-events-none absolute left-[15px]"
                          aria-hidden
                        />
                        <input
                          className={cn(
                            inputStyles,
                            "border-edge px-[46px] py-[13px] text-[16px] text-ink placeholder:text-dim/80 aria-invalid:border-urgent",
                          )}
                          id={name}
                          name={name}
                          type={
                            password ? (visible ? "text" : "password") : "email"
                          }
                          autoComplete={
                            password ? "current-password" : "username"
                          }
                          placeholder={
                            password ? "Wpisz hasło" : "email@student.pl"
                          }
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          required
                          aria-invalid={!!message}
                          aria-describedby={
                            message ? name + "-error" : undefined
                          }
                        />
                        {password && (
                          <button
                            type="button"
                            className="absolute right-1 rounded-full p-3"
                            aria-label={visible ? "Ukryj hasło" : "Pokaż hasło"}
                            onClick={() => setVisible(!visible)}
                          >
                            {visible ? <EyeOff /> : <Eye />}
                          </button>
                        )}
                      </div>
                      {message && (
                        <small id={name + "-error"} role="alert">
                          {message}
                        </small>
                      )}
                    </div>
                  );
                }}
              </form.Field>
            );
          })}
          {error && (
            <p className="text-[14px]" role="alert">
              {error}
            </p>
          )}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <button
                className={cn(
                  primaryButton,
                  "mt-1.5 min-h-[50px] text-[16px] font-[750] disabled:cursor-wait disabled:opacity-80",
                )}
                type="submit"
                disabled={submitting || redirecting}
              >
                {submitting || redirecting ? "Logowanie…" : "Zaloguj się"}
              </button>
            )}
          </form.Subscribe>
        </form>
      </section>
    </main>
  );
}
