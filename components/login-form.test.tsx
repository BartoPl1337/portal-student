import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, expect, it, vi } from "vitest";
import { endDemoSession } from "@/lib/demo-mode";
import LoginForm from "./login-form";

const { signIn, replace, refresh } = vi.hoisted(() => ({
  signIn: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { email: signIn } },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

beforeEach(() => {
  vi.clearAllMocks();
});

it("otwiera demo bez wysyłania formularza logowania", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<LoginForm demoEnabled />));
    const button = Array.from(container.querySelectorAll("button")).find(
      (item) => item.textContent === "Przeglądaj wersję demo",
    );
    expect(button).toBeDefined();
    await act(async () => button!.click());
    expect(signIn).not.toHaveBeenCalled();
    expect(document.cookie).toContain("portal-demo=1");
    expect(replace).toHaveBeenCalledWith("/");
    expect(refresh).toHaveBeenCalledOnce();
  } finally {
    endDemoSession();
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});

it("pokazuje błąd 401 i przechodzi do portalu dopiero po poprawnym logowaniu", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<LoginForm />));
    const fill = async (name: string, value: string) => {
      const field = container.querySelector<HTMLInputElement>(
        `input[name="${name}"]`,
      )!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )!.set!.call(field, value);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
    };
    const submit = () =>
      act(async () => {
        container.querySelector<HTMLFormElement>("form")!.requestSubmit();
      });
    const email = "student@example.invalid";
    signIn
      .mockResolvedValueOnce({ error: { status: 401 } })
      .mockResolvedValueOnce({ error: { status: 429 } })
      .mockResolvedValueOnce({ error: null });
    await fill("email", email);
    await fill("password", crypto.randomUUID());
    await submit();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "Nieprawidłowy adres e-mail lub hasło.",
    );
    expect(replace).not.toHaveBeenCalled();
    await submit();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "Zbyt wiele prób logowania.",
    );
    expect(replace).not.toHaveBeenCalled();
    const password = crypto.randomUUID();
    await fill("password", password);
    await submit();
    expect(signIn).toHaveBeenLastCalledWith({ email, password });
    expect(replace).toHaveBeenCalledWith("/");
    expect(refresh).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});
