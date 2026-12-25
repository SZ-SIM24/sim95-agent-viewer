import test from "node:test";
import assert from "node:assert/strict";
import { decryptEnvelope, encryptEnvelope } from "../lib/decrypt.js";
import { normalizeSnapshot } from "../lib/snapshot.js";

test("AES-256-GCM envelope round-trips with PBKDF2", () => {
  const payload = {
    agents: [{ id: "a1", name: "Atlas", status: "active", current_work: "Working" }],
    timeline: []
  };
  const envelope = encryptEnvelope(payload, "snapshot-key");
  const decoded = decryptEnvelope(envelope, "snapshot-key");
  assert.equal(decoded.agents[0].name, "Atlas");
  assert.throws(() => decryptEnvelope(envelope, "wrong-key"));
});

test("normalizeSnapshot fills idle counts and latest fields", () => {
  const data = normalizeSnapshot({
    agents: [
      { id: "1", name: "A", status: "idle", current_work: "Waiting" },
      { id: "2", name: "B", status: "blocked", blocker: "Need file" }
    ]
  });
  assert.equal(data.summary.idle, 1);
  assert.equal(data.summary.blocked, 1);
  assert.equal(data.agents[0].status, "blocked");
});
