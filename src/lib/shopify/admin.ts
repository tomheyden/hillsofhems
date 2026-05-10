import "server-only";

import { GraphQLClient } from "graphql-request";

import { publicEnv, serverEnv } from "./env";

// ─────────────────────────────────────────────────────────────────────────────
// Shopify Admin API client.
//
// Server-only. The `import "server-only"` directive turns any client-side
// import into a build error, so this module cannot leak into the browser
// bundle. Use it from route handlers, Server Actions, or webhooks.
//
// We deliberately keep the surface narrow — most reads should go through the
// Storefront API instead. Admin is for things Storefront can't do:
//   - draft order creation (B2B quote flow)
//   - inventory adjustments / fulfillment lookups
//   - customer/company writes
// ─────────────────────────────────────────────────────────────────────────────

function endpoint() {
  const pub = publicEnv();
  const srv = serverEnv();
  return `https://${pub.SHOPIFY_STORE_DOMAIN}/admin/api/${srv.SHOPIFY_ADMIN_API_VERSION}/graphql.json`;
}

function client() {
  const srv = serverEnv();
  if (!srv.SHOPIFY_ADMIN_API_TOKEN) {
    throw new Error(
      "[shopify admin] SHOPIFY_ADMIN_API_TOKEN is not set. Admin API is unavailable.",
    );
  }
  return new GraphQLClient(endpoint(), {
    headers: {
      "X-Shopify-Access-Token": srv.SHOPIFY_ADMIN_API_TOKEN,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });
}

/**
 * Run an Admin GraphQL operation. Prefer Storefront unless Admin is strictly
 * required (e.g. draft orders for the B2B quote flow).
 */
export async function admin<TResult = unknown, TVariables = unknown>(
  query: string,
  variables?: TVariables,
): Promise<TResult> {
  return client().request<TResult>(query, variables as Record<string, unknown>);
}
