import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { createTestConvex, createTestUser } from "./test.setup";

const origin = "http://localhost:3000";

describe("Better Auth przez HTTP", () => {
  beforeEach(() => {
    vi.stubEnv("SITE_URL", origin);
    vi.stubEnv("BETTER_AUTH_SECRET", crypto.randomUUID());
    vi.stubEnv("CONVEX_SITE_URL", "http://127.0.0.1:3211");
    vi.stubEnv("NEXT_PUBLIC_CONVEX_SITE_URL", "http://127.0.0.1:3211");
    vi.stubEnv("NEXT_PUBLIC_CONVEX_URL", "http://127.0.0.1:3210");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each(["student", "teacher", "admin"] as const)(
    "logowanie, sesja i jej unieważnienie dla roli %s",
    async (role) => {
      const t = createTestConvex();
      const teacher = await createTestUser(t, { role: "teacher" });
      await teacher.asUser.mutation(api.courses.createCourse, {
        name: "Analiza",
        description: "Kurs zamknięty",
      });
      const email = role + "@example.invalid";
      const password = crypto.randomUUID();
      const account = { email, password, name: "Tester", role };
      // Tylko transport jest lokalny. Żądanie przechodzi przez właściwy
      // Route Handler Next.js oraz router HTTP i adapter Better Auth w Convex.
      const { GET, POST } = await import("../app/api/auth/[...all]/route");
      vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
        const target = new URL(url);
        expect(target.origin).toBe("http://127.0.0.1:3211");
        return t.fetch(target.pathname + target.search, init);
      });
      const post = (path: string, body: object, cookie = "", site = origin) =>
        POST(
          new Request(origin + "/api/auth/" + path, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Origin: site,
              Cookie: cookie,
            },
            body: JSON.stringify(body),
          }),
        );
      const registration = await post("sign-up/email", account);
      expect(registration.status).toBe(400);
      expect(await registration.json()).toMatchObject({
        code: "EMAIL_PASSWORD_SIGN_UP_DISABLED",
      });

      const { userId } = await t.mutation(
        role === "student"
          ? internal.admin.createUser
          : internal.users.createUserWithProfile,
        account,
      );
      await t.run(async (ctx) => {
        expect(
          await ctx.db
            .query("courseParticipants")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .first(),
        ).toBeNull();
        expect(
          await ctx.db
            .query("userProfiles")
            .withIndex("by_userId", (q) => q.eq("userId", userId))
            .unique(),
        ).toMatchObject({ role });
      });
      const invalid = await post("sign-in/email", {
        email,
        password: crypto.randomUUID(),
      });
      expect(invalid.status).toBe(401);
      const rejected = await post(
        "sign-in/email",
        { email, password },
        "other=1",
        "https://other.invalid",
      );
      expect(rejected.status).toBe(403);
      expect(await rejected.json()).toMatchObject({ code: "INVALID_ORIGIN" });
      const login = await post("sign-in/email", { email, password });
      expect(login.status).toBe(200);
      const cookie = login.headers
        .get("set-cookie")
        ?.match(/better-auth\.session_token=[^;,]+/)?.[0];
      expect(cookie).toBeTruthy();
      const get = (path: string) =>
        GET(
          new Request(origin + "/api/auth/" + path, {
            headers: { Cookie: cookie! },
          }),
        );
      const session = () => get("get-session");
      expect(await (await session()).json()).toMatchObject({
        user: { id: userId, email },
      });
      const jwt = await get("convex/token");
      expect(jwt.status).toBe(200);
      const { token } = await jwt.json();
      const claims = JSON.parse(
        atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
      );
      expect(claims).toMatchObject({
        sub: userId,
        aud: "convex",
        sessionId: expect.any(String),
      });
      // convex-test przyjmuje zweryfikowaną tożsamość zamiast surowego JWT.
      const client = t.withIdentity({
        subject: claims.sub,
        sessionId: claims.sessionId,
      });
      expect(await client.query(api.profiles.me, {})).toMatchObject({
        userId,
        role,
      });
      const logout = await post("sign-out", {}, cookie);
      expect(logout.status).toBe(200);
      expect(logout.headers.get("set-cookie")).toContain(
        "better-auth.session_token=;",
      );
      expect(await client.query(api.auth.getCurrentUser, {})).toBeNull();
      expect((await get("convex/token")).status).toBe(401);
      expect(await (await session()).json()).toBeNull();
    },
  );

  it("egzekwuje rozproszony rate limit w bazie Convex i zwraca HTTP 429 po przekroczeniu progu logowań", async () => {
    const t = createTestConvex();
    const admin = await createTestUser(t, { name: "Admin", role: "admin" });
    const email = "ratelimit@example.invalid";
    const password = crypto.randomUUID();
    await admin.asUser.mutation(api.users.createAccountByAdmin, {
      email,
      password,
      name: "Test Rate Limit",
      role: "student",
    });

    const { POST } = await import("../app/api/auth/[...all]/route");
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
      const target = new URL(url);
      return t.fetch(target.pathname + target.search, init);
    });

    const attempt = (ip: string, pwd: string) =>
      POST(
        new Request(origin + "/api/auth/sign-in/email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: origin,
            "x-real-ip": ip,
          },
          body: JSON.stringify({ email, password: pwd }),
        }),
      );

    for (let i = 0; i < 5; i += 1) {
      const res = await attempt("203.0.113.10", crypto.randomUUID());
      expect(res.status).toBe(401);
    }

    const throttled = await attempt("203.0.113.10", password);
    expect(throttled.status).toBe(429);
    expect(Number(throttled.headers.get("x-retry-after"))).toBeGreaterThan(0);

    // Inny adres IP nie jest zablokowany przez licznik pierwszego IP
    const otherIpSuccess = await attempt("203.0.113.11", password);
    expect(otherIpSuccess.status).toBe(200);
  });
});
