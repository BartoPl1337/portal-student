import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import next from "next";

test("Zbudowany portal wymaga sesji na wszystkich stronach i przy pobieraniu plików", async () => {
  const app = next({ dev: false, hostname: "127.0.0.1" });
  const server = createServer(app.getRequestHandler());
  try {
    await app.prepare();
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const origin = "http://127.0.0.1:" + server.address().port;
    const get = (path) => fetch(origin + path, { redirect: "manual" });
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
    }
    const login = await get("/login");
    assert.equal(login.status, 200);
    const html = await login.text();
    assert.match(html, /Witaj ponownie/);
    assert.doesNotMatch(html, /Kontynuuj bez logowania/);
    assert.equal((await get("/api/files?personal=example")).status, 401);
  } finally {
    server.close();
    await app.close();
  }
});
