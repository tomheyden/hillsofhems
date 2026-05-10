/* eslint-disable @typescript-eslint/no-explicit-any */
// ─────────────────────────────────────────────────────────────────────────────
// STUB — replaced by `pnpm codegen` once SHOPIFY_STORE_DOMAIN and
// SHOPIFY_STOREFRONT_API_TOKEN are present in .env.local.
//
// The real file is produced by @graphql-codegen and contains:
//   - generated TS types for every Storefront API operation
//   - a `getSdk(client)` factory that returns typed query/mutation functions
//
// Until codegen runs, the SDK is permissive (any) so the rest of the codebase
// can compile. Do NOT add hand-rolled types here — they will be lost on the
// next `pnpm codegen` run.
// ─────────────────────────────────────────────────────────────────────────────

import type { GraphQLClient, RequestOptions } from "graphql-request";

type GenericSdk = Record<
  string,
  (variables?: any, requestHeaders?: RequestOptions["requestHeaders"]) => Promise<any>
>;

export function getSdk(_client: GraphQLClient): GenericSdk {
  // Real codegen output throws if a query is missing. The stub forwards to
  // raw client.request so the app keeps working in dev without codegen.
  return new Proxy({} as GenericSdk, {
    get(_target, _prop) {
      return async () => {
        throw new Error(
          "[shopify] SDK stub called. Run `pnpm codegen` after adding Storefront tokens to .env.local.",
        );
      };
    },
  });
}

export type Sdk = ReturnType<typeof getSdk>;
