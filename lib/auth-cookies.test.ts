import { describe, expect, it } from "vitest";
import { hasAuthSessionCookie } from "./auth-cookies";

describe("hasAuthSessionCookie", () => {
  it("wykrywa ciasteczka sesji Better Auth oraz tokenu Convex JWT", () => {
    expect(
      hasAuthSessionCookie([
        { name: "better-auth.session_token", value: "abc" },
      ]),
    ).toBe(true);
    expect(
      hasAuthSessionCookie([
        { name: "__Secure-better-auth.session_token", value: "xyz" },
      ]),
    ).toBe(true);
    expect(
      hasAuthSessionCookie([
        { name: "better-auth.convex_jwt", value: "jwt-value" },
      ]),
    ).toBe(true);
  });

  it("zwraca false dla gości, pustych wartości i samych preferencji", () => {
    expect(
      hasAuthSessionCookie([{ name: "unrelated_session_token", value: "x" }]),
    ).toBe(false);
    expect(hasAuthSessionCookie([])).toBe(false);
    expect(
      hasAuthSessionCookie([{ name: "student-portal-prefs", value: "%7B%7D" }]),
    ).toBe(false);
    expect(
      hasAuthSessionCookie([{ name: "better-auth.session_token", value: "" }]),
    ).toBe(false);
  });
});
