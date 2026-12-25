import { NextResponse } from "next/server";
import { isAuthenticatedRequest } from "@/lib/auth.js";
import { loadSnapshot } from "@/lib/snapshot.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  if (!isAuthenticatedRequest(request)) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  try {
    const loaded = loadSnapshot();
    return NextResponse.json({
      source: loaded.source,
      live: loaded.live,
      encryptedPresent: loaded.encryptedPresent === true,
      data: loaded.data
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load the activity snapshot." },
      { status: 500 }
    );
  }
}
