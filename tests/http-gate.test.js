import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.SIM95_TEST_BASE_URL;

test("password gate blocks snapshot access until login", { skip: !base }, async () => {
  const locked = await fetch(base + "/api/snapshot");
  assert.equal(locked.status, 401);

  const page = await fetch(base + "/");
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Agent monitor/);
  assert.doesNotMatch(html, /Search agents/);

  const enc = await fetch(base + "/data.enc.json");
  assert.notEqual(enc.status, 200);

  const bad = await fetch(base + "/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base, "Sec-Fetch-Site": "same-origin" },
    body: JSON.stringify({ password: "wrong-password" })
  });
  assert.equal(bad.status, 401);

  const password = process.env.SIM95_VIEWER_PASSWORD;
  const login = await fetch(base + "/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base, "Sec-Fetch-Site": "same-origin" },
    body: JSON.stringify({ password })
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie") || "";
  assert.match(cookie, /sim95_session=/);
  assert.match(cookie, /HttpOnly/i);

  const snap = await fetch(base + "/api/snapshot", {
    headers: { cookie: cookie.split(";")[0] }
  });
  assert.equal(snap.status, 200);
  const body = await snap.json();
  assert.ok(Array.isArray(body.data.agents));
});
