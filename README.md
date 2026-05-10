# Hills of Hems — Headless Shopify Storefront

Production-grade headless Shopify storefront for **Hills of Hems**, built with
Next.js (App Router), React 19, TypeScript strict, Tailwind v4, shadcn/ui,
and the Shopify Storefront / Customer Account / Admin GraphQL APIs.

**Locales:** `de` (default), `en` · **Currency:** EUR · **B2B:** ready
(feature-flagged via `NEXT_PUBLIC_B2B_ENABLED`)

> Bootstrapped on Next 16 instead of the brief's Next 15 — see
> [`docs/adr/0001-nextjs-16-instead-of-15.md`](docs/adr/0001-nextjs-16-instead-of-15.md).

## Setup

```bash
pnpm install
cp .env.local.example .env.local        # fill in tokens
pnpm codegen                            # generates src/lib/shopify/types.generated.ts
pnpm dev
```

`pnpm dev` serves the app at <http://localhost:3000>. `/` redirects to `/de`.

## Tokens — where to get them

| Variable                            | Where                                                                |
| ----------------------------------- | -------------------------------------------------------------------- |
| `SHOPIFY_STOREFRONT_API_TOKEN`      | Shopify Admin → Apps → Develop apps → Headless channel → Storefront  |
| `SHOPIFY_ADMIN_API_TOKEN`           | same app → Admin API integration (server-only)                       |
| `SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_*` | Sales channels → Headless → Customer Accounts                        |
| `SHOPIFY_WEBHOOK_SECRET`            | Shopify Admin → Notifications → Webhooks → "Reveal secret"           |

The Storefront token is public. Admin and Customer Account tokens are secrets —
they must never end up in a client bundle.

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
├── app/api/auth/[...customer]  # Customer Account API OAuth
├── app/api/revalidate          # Shopify webhooks → revalidateTag
├── lib/shopify                 # GraphQL clients, queries, mutations, codegen output
├── lib/b2b                     # buyer-company resolver, pricing helpers
├── lib/i18n                    # next-intl config
├── messages/{de,en}.json       # all UI copy (no hardcoded strings)
└── middleware.ts               # locale + cart + auth + B2B gate
```

## Adding a Shopify query

1. Drop a `.graphql` file in `src/lib/shopify/queries/` or `mutations/`.
2. Run `pnpm codegen` — types and a typed SDK function are regenerated.
3. Import the SDK function from `@/lib/shopify/client`.

Never inline untyped `` gql`…` `` strings in components. All operations live in
`.graphql` files and produce typed output.

## Deployment

Vercel. Anything that touches the Admin API runs on the Node runtime; the rest
can run on Fluid Compute. See `next.config.ts` for runtime overrides.
