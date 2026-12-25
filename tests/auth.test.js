import test from "node:test";
import assert from "node:assert/strict";
import {
  checkPassword,
  createSessionToken,
  verifySessionToken
} from "../lib/auth.js";

test("session tokens round-trip and reject tampering", () => {
  process.env.SIM95_VIEWER_PASSWORD = "test-viewer-password";
  const token = createSessionToken();
  assert.equal(verifySessionToken(token), true);
  assert.equal(verifySessionToken(token + "x"), false);
  assert.equal(verifySessionToken("nope"), false);
});

test("password check accepts only the configured secret", () => {
  process.env.SIM95_VIEWER_PASSWORD = "test-viewer-password";
  assert.equal(checkPassword("test-viewer-password"), true);
  assert.equal(checkPassword("wrong"), false);
});
