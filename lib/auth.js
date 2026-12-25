import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const COOKIE_NAME = "sim95_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14;
const LOCAL_PASSWORD_FILE = path.join(process.cwd(), ".local-viewer-password");

const attempts = new Map();

function sha256(value) {
  return crypto.createHash("sha256").update(String(value), "utf8").digest();
}

function safeEqual(a, b) {
  const left = sha256(a);
  const right = sha256(b);
  return crypto.timingSafeEqual(left, right);
}

export function getViewerPassword() {
  const fromEnv = process.env.SIM95_VIEWER_PASSWORD;
  if (fromEnv && fromEnv.length > 0) {
    return fromEnv;
  }

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  try {
    if (fs.existsSync(LOCAL_PASSWORD_FILE)) {
      const existing = fs.readFileSync(LOCAL_PASSWORD_FILE, "utf8").trim();
      if (existing) return existing;
    }
    const generated = crypto.randomBytes(18).toString("base64url");
    fs.writeFileSync(LOCAL_PASSWORD_FILE, generated + "\n", { mode: 0o600 });
    return generated;
  } catch {
    return "local-dev-only";
  }
}

function sessionSecret() {
  const password = getViewerPassword();
  if (!password) return null;
  return crypto.createHmac("sha256", password).update("sim95-session-v1").digest();
}

function sign(payload) {
  const secret = sessionSecret();
  if (!secret) return null;
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken() {
  const payload = Buffer.from(
    JSON.stringify({ v: 1, exp: Date.now() + SESSION_TTL_MS }),
    "utf8"
  ).toString("base64url");
  const signature = sign(payload);
  if (!signature) return null;
  return payload + "." + signature;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return false;
  }
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  if (!expected) return false;
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data && data.v === 1 && Number(data.exp) > Date.now();
  } catch {
    return false;
  }
}

export function passwordConfigured() {
  return Boolean(getViewerPassword());
}

export function checkPassword(candidate) {
  const expected = getViewerPassword();
  if (!expected || typeof candidate !== "string") return false;
  return safeEqual(candidate, expected);
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000)
  };
}

export function readCookie(header, name = COOKIE_NAME) {
  if (!header) return "";
  const parts = header.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return "";
}

export function isAuthenticatedRequest(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  return verifySessionToken(readCookie(cookieHeader));
}

export function clientKey(request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export function tooManyAttempts(key) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const record = attempts.get(key);
  if (!record || now - record.start > windowMs) {
    attempts.set(key, { start: now, count: 0 });
    return false;
  }
  return record.count >= 12;
}

export function recordAttempt(key, success) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const record = attempts.get(key);
  if (!record || now - record.start > windowMs) {
    attempts.set(key, { start: now, count: success ? 0 : 1 });
    return;
  }
  if (success) {
    attempts.delete(key);
    return;
  }
  record.count += 1;
}

export function sameOriginOrNone(request) {
  const site = request.headers.get("sec-fetch-site");
  if (site) {
    return site === "same-origin" || site === "none";
  }
  const origin = request.headers.get("origin");
  return Boolean(origin);
}
