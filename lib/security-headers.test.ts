import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
} from "./security-headers";

describe("lib/security-headers.ts", () => {
  it("buduje CSP dla produkcji HTTPS z dokładnymi domenami Convex i HSTS", () => {
    const headers = buildSecurityHeaders({
      isDev: false,
      isProduction: true,
      convexUrl: "https://example-123.convex.cloud",
      convexSiteUrl: "https://example-123.convex.site",
    });
    const map = new Map(headers.map((h) => [h.key, h.value]));

    const csp = map.get("Content-Security-Policy")!;
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("https://example-123.convex.cloud");
    expect(csp).toContain("wss://example-123.convex.cloud");
    expect(csp).toContain("https://example-123.convex.site");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("upgrade-insecure-requests");

    expect(map.get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(map.get("X-Frame-Options")).toBe("DENY");
    expect(map.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("nie wymusza upgrade-insecure-requests ani HSTS w lokalnym trybie developerskim HTTP", () => {
    const headers = buildSecurityHeaders({
      isDev: true,
      isProduction: false,
      convexUrl: "http://127.0.0.1:3210",
      convexSiteUrl: "http://127.0.0.1:3211",
    });
    const map = new Map(headers.map((h) => [h.key, h.value]));

    const csp = map.get("Content-Security-Policy")!;
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("http://127.0.0.1:3210");
    expect(csp).toContain("ws://127.0.0.1:3210");
    expect(csp).toContain("http://127.0.0.1:3211");
    expect(csp).not.toContain("upgrade-insecure-requests");
    expect(map.has("Strict-Transport-Security")).toBe(false);
  });

  it("obsługuje brak zmiennych środowiskowych bezpiecznym wzorcem domen Convex", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      convexUrl: "",
      convexSiteUrl: "",
    });
    expect(csp).toContain("https://*.convex.cloud");
    expect(csp).toContain("wss://*.convex.cloud");
    expect(csp).toContain("https://*.convex.site");
  });
});
