"use client";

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
      className="login"
      data-wall={prefs.wall}
      style={style}
      lang="pl"
    >
      <section className="work login-panel" aria-labelledby="login-title">
        <div className="brand">
          <Layers aria-hidden />
          Student Portal
        </div>
        <h1 id="login-title">Witaj ponownie</h1>
        <p>Zaloguj się do swojego konta studenckiego.</p>
        <form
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
                      <label htmlFor={name}>
                        {password ? "Hasło" : "Adres e-mail"}
                      </label>
                      <div className="login-input">
                        <Icon aria-hidden />
                        <input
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
                            className="icon"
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
          {error && <p role="alert">{error}</p>}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <button
                className="pill"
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
