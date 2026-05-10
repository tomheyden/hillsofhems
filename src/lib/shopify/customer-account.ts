import "server-only";

import { GraphQLClient } from "graphql-request";

import { serverEnv } from "./env";

// ─────────────────────────────────────────────────────────────────────────────
// Shopify Customer Account API client (OAuth + PKCE).
//
// The Customer Account API is the OIDC/OAuth2 surface used for:
//   - customer login / logout / token refresh
//   - reading orders, addresses, account details
//   - B2B: companyContacts → companyLocationId → buyer identity on the cart
//
// All endpoints expect a *customer* access token, not the storefront one.
// Tokens are obtained via the PKCE flow handled in
// src/app/api/auth/[...customer]/route.ts and stored in httpOnly cookies.
// ─────────────────────────────────────────────────────────────────────────────

export type CustomerSession = {
  accessToken: string;
  refreshToken: string;
  idToken?: string;
  expiresAt: number; // epoch ms
};

function baseUrl() {
  const env = serverEnv();
  if (!env.SHOPIFY_CUSTOMER_ACCOUNT_API_URL) {
    throw new Error(
      "[shopify customer-account] SHOPIFY_CUSTOMER_ACCOUNT_API_URL is not set.",
    );
  }
  return env.SHOPIFY_CUSTOMER_ACCOUNT_API_URL.replace(/\/$/, "");
}

function clientId() {
  const env = serverEnv();
  if (!env.SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID) {
    throw new Error(
      "[shopify customer-account] SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID is not set.",
    );
  }
  return env.SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID;
}

function redirectUri() {
  const env = serverEnv();
  if (!env.SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI) {
    throw new Error(
      "[shopify customer-account] SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI is not set.",
    );
  }
  return env.SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI;
}

// ─── PKCE primitives ────────────────────────────────────────────────────────

function base64url(buf: ArrayBuffer | Uint8Array) {
  const bytes =
    buf instanceof Uint8Array ? buf : new Uint8Array(buf as ArrayBuffer);
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

export function createPkceVerifier() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64url(bytes);
}

export async function pkceChallenge(verifier: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return base64url(digest);
}

// ─── OAuth flow ─────────────────────────────────────────────────────────────

export function authorizationUrl(opts: {
  state: string;
  nonce: string;
  codeChallenge: string;
  scopes?: string[];
}) {
  const scopes = opts.scopes ?? [
    "openid",
    "email",
    "customer-account-api:full",
  ];
  const url = new URL(`${baseUrl()}/auth/oauth/authorize`);
  url.searchParams.set("client_id", clientId());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("scope", scopes.join(" "));
  url.searchParams.set("state", opts.state);
  url.searchParams.set("nonce", opts.nonce);
  url.searchParams.set("code_challenge", opts.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export async function exchangeCode(opts: {
  code: string;
  codeVerifier: string;
}): Promise<CustomerSession> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId(),
    redirect_uri: redirectUri(),
    code: opts.code,
    code_verifier: opts.codeVerifier,
  });
  const res = await fetch(`${baseUrl()}/auth/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    throw new Error(
      `[shopify customer-account] token exchange failed: ${res.status} ${await res.text()}`,
    );
  }
  const json = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    id_token?: string;
    expires_in: number;
  };
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    idToken: json.id_token,
    expiresAt: Date.now() + json.expires_in * 1000,
  };
}

export async function refreshSession(
  refreshToken: string,
): Promise<CustomerSession> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: clientId(),
    refresh_token: refreshToken,
  });
  const res = await fetch(`${baseUrl()}/auth/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    throw new Error(
      `[shopify customer-account] refresh failed: ${res.status} ${await res.text()}`,
    );
  }
  const json = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    id_token?: string;
    expires_in: number;
  };
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    idToken: json.id_token,
    expiresAt: Date.now() + json.expires_in * 1000,
  };
}

export function logoutUrl(idToken?: string, postLogoutRedirect?: string) {
  const url = new URL(`${baseUrl()}/auth/logout`);
  if (idToken) url.searchParams.set("id_token_hint", idToken);
  if (postLogoutRedirect)
    url.searchParams.set("post_logout_redirect_uri", postLogoutRedirect);
  return url.toString();
}

// ─── Authenticated GraphQL ──────────────────────────────────────────────────

/**
 * Build a GraphQL client bound to the current customer session. Use this for
 * `customer { ... }` queries against the Customer Account API.
 */
export function customerGraphQL(session: CustomerSession) {
  return new GraphQLClient(`${baseUrl()}/account/customer/api/graphql`, {
    headers: {
      Authorization: session.accessToken,
      "Content-Type": "application/json",
    },
  });
}
