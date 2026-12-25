"use client";

import { useState } from "react";

export default function LockScreen() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    if (!password) {
      setError("Enter the password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload.error || "Unable to unlock.");
        setBusy(false);
        return;
      }
      window.location.reload();
    } catch {
      setError("Unable to unlock. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <main className="lock-screen">
      <section className="lock-card" aria-labelledby="lock-title">
        <p className="eyebrow">Simulation95</p>
        <h1 id="lock-title">Agent monitor</h1>
        <p className="lock-copy">Enter the viewer password to see live agent activity.</p>
        <form onSubmit={onSubmit} className="lock-form">
          <label htmlFor="password">Password</label>
          <div className="password-row">
            <input
              id="password"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck="false"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
            />
            <button
              type="button"
              className="ghost"
              onClick={() => setVisible((value) => !value)}
              aria-pressed={visible}
            >
              {visible ? "Hide" : "Show"}
            </button>
          </div>
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Unlocking…" : "Unlock"}
          </button>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </section>
    </main>
  );
}
