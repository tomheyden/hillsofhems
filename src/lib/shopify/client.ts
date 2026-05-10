import { GraphQLClient } from "graphql-request";

import { publicEnv } from "./env";
import { getSdk } from "./types.generated";

// ─────────────────────────────────────────────────────────────────────────────
// Shopify Storefront API client.
//
// Public token — safe to expose to the browser. We still prefer to call from
// Server Components / Server Actions so that revalidation tags and cookies can
// be attached, and to keep response bodies out of the client bundle.
// ─────────────────────────────────────────────────────────────────────────────

type FetchOptions = {
  // Override the buyer identity per-request (used for B2B price lists).
  buyerIp?: string;
  // Next.js fetch tag for revalidateTag()
  tags?: string[];
  // Hard cache-control. Use undefined for the framework default (dynamic).
  revalidate?: number | false;
  // Locale-aware country/language hints (Shopify @inContext directive helpers).
  country?: string;
  language?: string;
};

function buildHeaders(opts: FetchOptions | undefined) {
  const env = publicEnv();
  const headers: Record<string, string> = {
    "X-Shopify-Storefront-Access-Token": env.SHOPIFY_STOREFRONT_API_TOKEN,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (opts?.buyerIp) headers["Shopify-Storefront-Buyer-IP"] = opts.buyerIp;
  return headers;
}

function endpoint() {
  const env = publicEnv();
  return `https://${env.SHOPIFY_STORE_DOMAIN}/api/${env.SHOPIFY_STOREFRONT_API_VERSION}/graphql.json`;
}

/**
 * Create a typed Storefront SDK bound to per-request options.
 *
 * Use this from Server Components / Server Actions:
 *
 *   const sdk = storefront({ tags: ['product:t-shirt'] });
 *   const { product } = await sdk.getProductByHandle({ handle: 't-shirt' });
 */
export function storefront(opts: FetchOptions = {}) {
  const client = new GraphQLClient(endpoint(), {
    headers: buildHeaders(opts),
    // Wire Next.js fetch cache via the underlying fetch options.
    // graphql-request@7 forwards `next` and `cache` through to fetch().
    fetch: (input, init = {}) =>
      fetch(input, {
        ...init,
        next: {
          tags: opts.tags,
          revalidate: opts.revalidate === false ? 0 : opts.revalidate,
        },
      }),
  });
  return getSdk(client);
}

/**
 * Lower-level escape hatch for ad-hoc queries that don't yet have a typed SDK
 * binding (e.g. introspection during a migration). Prefer `storefront()`.
 */
export function rawStorefront(opts: FetchOptions = {}) {
  return new GraphQLClient(endpoint(), {
    headers: buildHeaders(opts),
    fetch: (input, init = {}) =>
      fetch(input, {
        ...init,
        next: {
          tags: opts.tags,
          revalidate: opts.revalidate === false ? 0 : opts.revalidate,
        },
      }),
  });
}
