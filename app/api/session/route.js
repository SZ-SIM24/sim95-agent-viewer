import { NextResponse } from "next/server";
import { isAuthenticatedRequest } from "@/lib/auth.js";

export async function GET(request) {
  return NextResponse.json({ authenticated: isAuthenticatedRequest(request) });
}
