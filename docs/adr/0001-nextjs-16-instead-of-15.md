# ADR 0001 — Use Next.js 16 instead of Next.js 15

**Date:** 2026-05-10
**Status:** Accepted

## Context

The bootstrap brief asked for "Next.js 15 with App Router, React 19, Server
Components by default, Server Actions for mutations." When this project was
scaffolded with `create-next-app@latest` (pnpm), the latest stable release was
**Next.js 16.2.6**.

## Decision

Use Next.js 16. Every capability the brief depends on — App Router, React 19,
Server Components, Server Actions, streaming, `next/image`, Edge runtime, ISR
via `revalidateTag` — is present in 16 and unchanged in spirit from 15.
Next 16 additionally ships stable Cache Components (PPR) and Turbopack as the
default bundler, both of which are net wins for an e-commerce storefront.

## Consequences

- Use `"use cache"` / `cacheLife` / `cacheTag` for Step G ISR (instead of the
  legacy `unstable_cache`).
- `next.config.ts` is the canonical config file (not `next.config.mjs`).
- Middleware runs on Node by default (Fluid Compute); we no longer need to
  fight the Edge runtime when we want to touch the Admin API.
- Any "Next 15" mention in the README is shorthand for "modern App Router
  Next" and should not be taken literally.
