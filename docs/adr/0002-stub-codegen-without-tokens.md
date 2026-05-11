# ADR 0002 — Permissive stub for `types.generated.ts` without tokens

**Date:** 2026-05-10
**Status:** Accepted

## Context

The bootstrap brief mandates `pnpm codegen` against the live Storefront API to
produce a typed SDK. The project was scaffolded without Shopify tokens, so
codegen cannot run yet. We still need every route to compile and the dev
server to start so the rest of the work can proceed.

## Decision

Ship `src/lib/shopify/types.generated.ts` as a hand-rolled stub that:

1. Exports a permissive `getSdk(client)` returning a `Proxy` whose methods
   throw a clear "run `pnpm codegen`" error when invoked.
2. Carries a top-level comment warning that codegen will overwrite the file.

This keeps `tsc --noEmit` green and lets every page render, while making it
impossible to ship a build that silently fetches nothing — the first call
into the SDK at runtime surfaces the missing-codegen state.

## Consequences

- The first `pnpm codegen` run after tokens land *replaces* this file. Do
  not add hand-written types here — they will be lost.
- The Playwright happy-path test skips when `SHOPIFY_STOREFRONT_API_TOKEN`
  is missing, so CI without secrets still passes.
- Tests verify the stub behaviour: `sdk.getShop()` rejects with `/pnpm
  codegen/` in `tests/unit/shopify-client.test.ts`.
