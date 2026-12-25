import { NextResponse } from "next/server";
import { COOKIE_NAME, cookieOptions, sameOriginOrNone } from "@/lib/auth.js";

export async function POST(request) {
  if (!sameOriginOrNone(request)) {
    return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, "", { ...cookieOptions(), maxAge: 0 });
  return response;
}
