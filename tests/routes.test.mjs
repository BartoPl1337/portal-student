import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import next from "next";

function assertSecurityHeaders(response, label) {
  const csp = response.headers.get("content-security-policy");
  assert.ok(csp, `${label}: brak Content-Security-Policy`);
  assert.match(csp, /default-src 'self'/, label);
  assert.match(csp, /frame-ancestors 'none'/, label);
  assert.match(csp, /object-src 'none'/, label);
  assert.equal(
    response.headers.get("x-frame-options"),
    "DENY",
    `${label}: X-Frame-Options`,
  );
  assert.equal(
    response.headers.get("x-content-type-options"),
    "nosniff",
    `${label}: X-Content-Type-Options`,
  );
  assert.equal(
    response.headers.get("referrer-policy"),
    "strict-origin-when-cross-origin",
    `${label}: Referrer-Policy`,
  );
  assert.match(
    response.headers.get("strict-transport-security") ?? "",
    /max-age=\d+/,
    `${label}: Strict-Transport-Security`,
  );
}

test("Portal rozróżnia gościa i demo, zwraca nagłówki CSP/HSTS i chroni pliki", async () => {
  const app = next({ dev: false, hostname: "127.0.0.1" });
  const server = createServer(app.getRequestHandler());
  try {
    await app.prepare();
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + server.address().port;
    const get = (path, cookie) =>
      fetch(origin + path, {
        redirect: "manual",
        headers: cookie ? { cookie } : {},
      });
    const demoEnabled = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
    const demoCookie = "portal-demo=1";
    for (const path of [
      "/",
      "/announcements",
      "/calendar",
      "/courses",
      "/forum",
      "/materials",
      "/messages",
      "/profile",
      "/settings",
    ]) {
      const response = await get(path);
      assert.equal(response.status, 307, path);
      assert.equal(
        new URL(response.headers.get("location"), origin).pathname,
        "/login",
        path,
      );
      assertSecurityHeaders(response, path);
      const demo = await get(path, demoCookie);
      assert.equal(demo.status, demoEnabled ? 200 : 307, path);
      if (demoEnabled) {
        assert.match(await demo.text(), /Tryb demo\./, path);
      }
    }
    const login = await get("/login");
    assert.equal(login.status, 200);
    assertSecurityHeaders(login, "/login");
    const html = await login.text();
    assert.match(html, /Witaj ponownie/);
    assert.equal(html.includes("Przeglądaj wersję demo"), demoEnabled);
    assert.equal((await get("/", "portal-demo=0")).status, 307);
    assert.equal((await get("/api/files?personal=example")).status, 401);
    assert.equal(
      (await get("/api/files?personal=example", demoCookie)).status,
      401,
    );
  } finally {
    server.close();
    await app.close();
  }
});
