# Hills of Hems — Headless Shopify Storefront

Production-grade headless Shopify storefront for **Hills of Hems**, built with
Next.js (App Router), React 19, TypeScript strict, Tailwind v4, shadcn/ui,
and the Shopify Storefront / Customer Account / Admin GraphQL APIs.

**Locales:** `de` (default), `en` · **Currency:** EUR · **B2B:** ready,
feature-flagged via `NEXT_PUBLIC_B2B_ENABLED`

> Bootstrapped on Next 16 instead of the brief's Next 15 — see
> [`docs/adr/0001-nextjs-16-instead-of-15.md`](docs/adr/0001-nextjs-16-instead-of-15.md).

## Setup

```bash
pnpm install
cp .env.local.example .env.local       # then fill in tokens
pnpm codegen                           # generates src/lib/shopify/types.generated.ts
pnpm dev
```

`pnpm dev` serves the app at <http://localhost:3000>. `/` redirects to `/de`.
Until `pnpm codegen` runs against a real Shopify store the SDK is a permissive
stub that throws on first call — every page renders, but data fetches fail
loudly with `run pnpm codegen`.

## Tokens — where to get them

| Variable                            | Where                                                                |
| ----------------------------------- | -------------------------------------------------------------------- |
| `SHOPIFY_STOREFRONT_API_TOKEN`      | Shopify Admin → Apps → Develop apps → Headless channel → Storefront  |
| `SHOPIFY_ADMIN_API_TOKEN`           | same app → Admin API integration (server-only)                       |
| `SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_*` | Sales channels → Headless → Customer Accounts                        |
| `SHOPIFY_WEBHOOK_SECRET`            | Shopify Admin → Notifications → Webhooks → "Reveal secret"           |

The Storefront token is public. Admin and Customer Account tokens are secrets
— they are gated behind `import "server-only"` and the build will fail if
they reach the client bundle.

## Scripts

| Command          | Purpose                          |
| ---------------- | -------------------------------- |
| `pnpm dev`       | Next dev server (Turbopack)      |
| `pnpm build`     | Production build                 |
| `pnpm codegen`   | Regenerate Shopify GraphQL types |
| `pnpm typecheck` | `tsc --noEmit`                   |
| `pnpm lint`      | ESLint                           |
| `pnpm format`    | Prettier write                   |
| `pnpm test`      | Vitest (unit)                    |
| `pnpm test:e2e`  | Playwright (E2E)                 |
| `pnpm validate`  | typecheck + lint + unit tests    |

## Architecture

```
src/
├── app/[locale]/(storefront)   # product, collection, cart, search, CMS pages
├── app/[locale]/(account)      # /account, /account/orders, /account/company
├── app/[locale]/(b2b)          # /b2b/quote (request-for-quote)
├── app/api/auth/[...customer]  # Customer Account API OAuth (PKCE)
├── app/api/revalidate          # HMAC-verified Shopify webhook → revalidateTag
├── app/api/healthz             # edge-runtime probe
├── app/sitemap.ts              # locale-aware product/collection sitemap
├── app/robots.ts               # disallows /api/, /account/, /b2b/
├── lib/shopify                 # GraphQL clients, queries, mutations, codegen output
├── lib/auth/session.ts         # httpOnly session with auto-refresh
├── lib/b2b                     # buyer-company resolver, B2B pricing helpers
├── lib/i18n                    # next-intl config, routing, navigation
├── lib/notifications.ts        # sales-team email (Resend + dev fallback)
├── messages/{de,en}.json       # all UI copy (no hardcoded strings)
└── middleware.ts               # locale + cart cookie + session + b2b headers
```

### Data flow

- **Reads** go through `storefront()` (typed, public) with per-request
  `next.tags` so webhooks can invalidate via `revalidateTag`.
- **Cart mutations** are Server Actions in `components/cart/actions.ts`,
  wrapping `lib/shopify/cart.ts`. The cart ID lives in an httpOnly cookie.
- **Checkout** redirects to `cart.checkoutUrl` — never custom checkout.
- **Customer Account** flow (`/api/auth/[...customer]`) uses PKCE; tokens
  are persisted to an httpOnly cookie and refreshed 60s before expiry.
- **B2B** is resolved server-side via `resolveBuyerCompany()` and applied
  to the cart with `applyB2BBuyerIdentity()` — Shopify then returns B2B
  prices automatically.

## Adding a Shopify query

1. Drop a `.graphql` file in `src/lib/shopify/queries/` or `mutations/`.
2. Run `pnpm codegen` — types and a typed SDK function are regenerated.
3. Import the SDK function via `storefront()` from `@/lib/shopify`.

Never inline untyped `` gql`…` `` strings in components. Operations live in
`.graphql` files and produce typed output.

## Enabling B2B later

When the Shopify store has the B2B/Plus feature enabled:

1. Set `NEXT_PUBLIC_B2B_ENABLED=true` in `.env.local` (and on Vercel).
2. `resolveBuyerCompany()` will start hitting the Customer Account API for
   `customer.companyContacts` and persisting `companyLocationId`.
3. PDP, cart, and `/account/company` automatically show B2B price + the
   location selector.
4. The `/b2b/quote` form works regardless of the flag — it creates a
   `quote-request` tagged draft order via the Admin API and emails sales.

## Webhooks

Subscribe in Shopify Admin → Notifications → Webhooks:

| Topic                     | URL                                       |
| ------------------------- | ----------------------------------------- |
| `products/update`         | `https://hillsofhems.com/api/revalidate` |
| `products/create`         | same                                      |
| `collections/update`      | same                                      |
| `collections/create`      | same                                      |
| `inventory_levels/update` | same                                      |

Set the same secret in `SHOPIFY_WEBHOOK_SECRET`. The route verifies the
`X-Shopify-Hmac-Sha256` header with `crypto.timingSafeEqual`.

## Deployment (Vercel)

The project is Vercel-native — drop it into the Vercel dashboard or run
`vercel` from the CLI. Per route:

| Route                          | Runtime       | Why                                |
| ------------------------------ | ------------- | ---------------------------------- |
| `/api/auth/[...customer]`      | `nodejs`      | reads + writes httpOnly cookies    |
| `/api/revalidate`              | `nodejs`      | uses `node:crypto` for HMAC        |
| `/api/healthz`                 | `edge`        | trivial JSON                       |
| everything else                | Fluid Compute | default — RSC, Server Actions, etc |

Env vars: `vercel env pull .env.local` once the project is linked to fetch
the matching set.

### Quality gates

CI should run `pnpm validate` (typecheck + lint + unit) plus
`pnpm test:e2e`. The Playwright suite skips the full cart walkthrough
unless `SHOPIFY_STOREFRONT_API_TOKEN` is present, so it's safe on PRs from
forks without secrets.
