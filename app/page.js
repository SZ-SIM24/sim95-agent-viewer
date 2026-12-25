import { cookies } from "next/headers";
import { COOKIE_NAME, verifySessionToken } from "@/lib/auth.js";
import LockScreen from "@/components/LockScreen.js";
import Monitor from "@/components/Monitor.js";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value || "";
  if (!verifySessionToken(token)) {
    return <LockScreen />;
  }
  return <Monitor />;
}
