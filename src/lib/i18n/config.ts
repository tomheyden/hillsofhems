export const locales = ["de", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "de";

export const localePrefix = "always"; // /de/... and /en/... — never bare paths

// Map locale → Shopify @inContext directive country / language. Both DE and EN
// resolve to Germany / EUR for now — the language selection toggles the
// translated copy in Shopify, not the market.
export const localeShopifyContext: Record<
  Locale,
  { country: string; language: string }
> = {
  de: { country: "DE", language: "DE" },
  en: { country: "DE", language: "EN" },
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
