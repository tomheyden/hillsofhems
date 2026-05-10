import "server-only";

import { cookies } from "next/headers";

import type { CustomerSession } from "@/lib/shopify/customer-account";
import { refreshSession } from "@/lib/shopify/customer-account";

const SESSION_COOKIE = "hoh_session";

// ─────────────────────────────────────────────────────────────────────────────
// Session persistence in httpOnly cookies. We store the whole session object
// as JSON for simplicity — its envelope is small (two tokens + an expiry) and
// the cookie is httpOnly so it never reaches client JS.
// ─────────────────────────────────────────────────────────────────────────────

export async function readSession(): Promise<CustomerSession | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CustomerSession;
    if (typeof parsed.accessToken !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function writeSession(session: CustomerSession) {
  const store = await cookies();
  store.set(SESSION_COOKIE, JSON.stringify(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(session.expiresAt),
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Return a session that is guaranteed to have a valid access token. Refreshes
 * automatically if the access token is within 60 seconds of expiry. Returns
 * null if no session exists or refresh fails.
 */
export async function getValidSession(): Promise<CustomerSession | null> {
  const session = await readSession();
  if (!session) return null;
  const threshold = Date.now() + 60_000;
  if (session.expiresAt > threshold) return session;
  try {
    const refreshed = await refreshSession(session.refreshToken);
    await writeSession(refreshed);
    return refreshed;
  } catch {
    await clearSession();
    return null;
  }
}
