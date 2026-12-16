import { describe, expect, it } from "vitest";
import { loginSchema } from "./auth";

describe("loginSchema", () => {
  it("akceptuje poprawny adres e-mail i hasło min. 8 znaków", () => {
    const result = loginSchema.safeParse({
      email: "jan.kowalski@student.pl",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });

  it("akceptuje dokładnie 8-znakowe hasło (granica)", () => {
    const result = loginSchema.safeParse({
      email: "a@b.pl",
      password: "12345678",
    });
    expect(result.success).toBe(true);
  });

  it("odrzuca niepoprawny adres e-mail", () => {
    const result = loginSchema.safeParse({
      email: "nie-email",
      password: "password123",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Podaj poprawny adres e-mail.",
      );
    }
  });

  it("odrzuca hasło krótsze niż 8 znaków", () => {
    const result = loginSchema.safeParse({
      email: "jan@student.pl",
      password: "short",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Hasło musi mieć co najmniej 8 znaków.",
      );
    }
  });

  it("odrzuca puste pola", () => {
    const result = loginSchema.safeParse({ email: "", password: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toHaveLength(2);
    }
  });
});
