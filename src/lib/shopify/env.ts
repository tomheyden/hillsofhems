import { z } from "zod";

// ─────────────────────────────────────────────────────────────────────────────
// Shopify environment configuration.
//
// Split into PUBLIC vs SERVER schemas so that accidentally touching server
// secrets from a client component is a build-time error (publicEnv is the
// only safe-for-client surface).
// ─────────────────────────────────────────────────────────────────────────────

const publicSchema = z.object({
  SHOPIFY_STORE_DOMAIN: z.string().min(1, "SHOPIFY_STORE_DOMAIN is required"),
  SHOPIFY_STOREFRONT_API_VERSION: z.string().default("2025-01"),
  SHOPIFY_STOREFRONT_API_TOKEN: z
    .string()
    .min(1, "SHOPIFY_STOREFRONT_API_TOKEN is required"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_DEFAULT_LOCALE: z.enum(["de", "en"]).default("de"),
  NEXT_PUBLIC_CURRENCY: z.string().default("EUR"),
  NEXT_PUBLIC_B2B_ENABLED: z
    .union([z.literal("true"), z.literal("false")])
    .default("false")
    .transform((v) => v === "true"),
});

const serverSchema = z.object({
  SHOPIFY_ADMIN_API_VERSION: z.string().default("2025-01"),
  SHOPIFY_ADMIN_API_TOKEN: z.string().optional(),
  SHOPIFY_CUSTOMER_ACCOUNT_API_URL: z.string().optional(),
  SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID: z.string().optional(),
  SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_SECRET: z.string().optional(),
  SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI: z.string().optional(),
  SHOPIFY_WEBHOOK_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  SALES_EMAIL_TO: z.string().email().optional(),
});

// Read-once with lazy validation so unit tests can stub env at import-time.
let _publicCache: z.infer<typeof publicSchema> | null = null;
let _serverCache: z.infer<typeof serverSchema> | null = null;

export function publicEnv() {
  if (_publicCache) return _publicCache;
  const parsed = publicSchema.safeParse(process.env);
  if (!parsed.success) {
    // Permit "empty" envs during build / typecheck — fail loudly at runtime.
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        `[shopify env] Invalid public env: ${parsed.error.message}`,
      );
    }
    _publicCache = {
      SHOPIFY_STORE_DOMAIN: process.env.SHOPIFY_STORE_DOMAIN ?? "",
      SHOPIFY_STOREFRONT_API_VERSION:
        process.env.SHOPIFY_STOREFRONT_API_VERSION ?? "2025-01",
      SHOPIFY_STOREFRONT_API_TOKEN:
        process.env.SHOPIFY_STOREFRONT_API_TOKEN ?? "",
      NEXT_PUBLIC_SITE_URL:
        process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
      NEXT_PUBLIC_DEFAULT_LOCALE:
        (process.env.NEXT_PUBLIC_DEFAULT_LOCALE as "de" | "en") ?? "de",
      NEXT_PUBLIC_CURRENCY: process.env.NEXT_PUBLIC_CURRENCY ?? "EUR",
      NEXT_PUBLIC_B2B_ENABLED: process.env.NEXT_PUBLIC_B2B_ENABLED === "true",
    };
    return _publicCache;
  }
  _publicCache = parsed.data;
  return _publicCache;
}

export function serverEnv() {
  if (typeof window !== "undefined") {
    throw new Error(
      "[shopify env] serverEnv() called from the browser. Move this call to a Server Component, Server Action, or route handler.",
    );
  }
  if (_serverCache) return _serverCache;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `[shopify env] Invalid server env: ${parsed.error.message}`,
    );
  }
  _serverCache = parsed.data;
  return _serverCache;
}
