import {
  PortalField,
  PortalInput,
  SubmitButton,
} from "@/components/shared/portal-form";
import { FieldError } from "@/components/ui/field";
import { useState } from "react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { PasswordToggle } from "./password-toggle";

const formSchema = z.object({
  email: z.email("Podaj poprawny adres e-mail."),
  password: z.string().min(8, "Hasło musi mieć co najmniej 8 znaków."),
});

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

export function CredentialsForm() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: formSchema },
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
