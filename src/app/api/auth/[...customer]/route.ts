import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import {
  authorizationUrl,
  createPkceVerifier,
  exchangeCode,
  logoutUrl,
  pkceChallenge,
} from "@/lib/shopify/customer-account";
import { clearSession, writeSession } from "@/lib/auth/session";
import { publicEnv } from "@/lib/shopify/env";

// Force the Node.js runtime — this route touches server-only secrets and the
// session cookie surface.
export const runtime = "nodejs";

const PKCE_COOKIE = "hoh_pkce";
const STATE_COOKIE = "hoh_oauth_state";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ customer: string[] }> },
) {
  const { customer } = await ctx.params;
  const action = customer[0];
  const env = publicEnv();
  const origin = env.NEXT_PUBLIC_SITE_URL;

  switch (action) {
    case "login":
      return startLogin(req);
    case "callback":
      return finishCallback(req);
    case "logout":
      return doLogout(req);
    default:
      return NextResponse.json({ error: "unknown action" }, { status: 404 });
  }

  // unreachable, but TS likes a final statement
  return NextResponse.redirect(origin);
}

async function startLogin(req: Request) {
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("return") ?? "/de/account";
  const verifier = createPkceVerifier();
  const challenge = await pkceChallenge(verifier);
  const state = crypto.randomUUID();
  const nonce = crypto.randomUUID();

  const store = await cookies();
  store.set(PKCE_COOKIE, verifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60,
  });
  store.set(STATE_COOKIE, JSON.stringify({ state, returnTo }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 10 * 60,
  });

  const target = authorizationUrl({
    state,
    nonce,
    codeChallenge: challenge,
  });
  return NextResponse.redirect(target);
}

async function finishCallback(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const stateParam = url.searchParams.get("state");
  if (!code || !stateParam) {
    return NextResponse.json({ error: "missing code/state" }, { status: 400 });
  }

  const store = await cookies();
  const verifier = store.get(PKCE_COOKIE)?.value;
  const stateRaw = store.get(STATE_COOKIE)?.value;
  if (!verifier || !stateRaw) {
    return NextResponse.json(
      { error: "missing oauth state cookies" },
      { status: 400 },
    );
  }
  const stateObj = JSON.parse(stateRaw) as { state: string; returnTo: string };
  if (stateObj.state !== stateParam) {
    return NextResponse.json({ error: "state mismatch" }, { status: 400 });
  }

  const session = await exchangeCode({ code, codeVerifier: verifier });
  await writeSession(session);

  store.delete(PKCE_COOKIE);
  store.delete(STATE_COOKIE);

  const env = publicEnv();
  return NextResponse.redirect(
    `${env.NEXT_PUBLIC_SITE_URL}${stateObj.returnTo}`,
  );
}

async function doLogout(req: Request) {
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("return") ?? "/";
  const env = publicEnv();
  // Best-effort: hit Shopify's logout URL if configured, otherwise just clear
  // the local session.
  try {
    const target = logoutUrl(
      undefined,
      `${env.NEXT_PUBLIC_SITE_URL}${returnTo}`,
    );
    await clearSession();
    return NextResponse.redirect(target);
  } catch {
    await clearSession();
    return NextResponse.redirect(`${env.NEXT_PUBLIC_SITE_URL}${returnTo}`);
  }
}
