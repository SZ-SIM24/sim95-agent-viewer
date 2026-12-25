import { NextResponse } from "next/server";
import {
  COOKIE_NAME,
  checkPassword,
  clientKey,
  cookieOptions,
  createSessionToken,
  passwordConfigured,
  recordAttempt,
  sameOriginOrNone,
  tooManyAttempts
} from "@/lib/auth.js";

export async function POST(request) {
  if (!sameOriginOrNone(request)) {
    return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  }

  if (!passwordConfigured()) {
    return NextResponse.json(
      { error: "This viewer is locked until its password is configured." },
      { status: 503 }
    );
  }

  const key = clientKey(request);
  if (tooManyAttempts(key)) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429 }
    );
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const password = typeof body.password === "string" ? body.password : "";
  const ok = checkPassword(password);
  recordAttempt(key, ok);

  if (!ok) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const token = createSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, token, cookieOptions());
  return response;
}
