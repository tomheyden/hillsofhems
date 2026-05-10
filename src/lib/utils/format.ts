import { publicEnv } from "@/lib/shopify/env";

type MoneyLike =
  | { amount: string | number; currencyCode?: string }
  | null
  | undefined;

export function formatMoney(money: MoneyLike, locale: string) {
  if (!money) return "";
  const env = publicEnv();
  const currency = money.currencyCode ?? env.NEXT_PUBLIC_CURRENCY;
  const amount =
    typeof money.amount === "string" ? parseFloat(money.amount) : money.amount;
  if (Number.isNaN(amount)) return "";
  return new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPriceRange(
  range:
    | {
        minVariantPrice: MoneyLike;
        maxVariantPrice?: MoneyLike;
      }
    | null
    | undefined,
  locale: string,
) {
  if (!range) return "";
  const min = formatMoney(range.minVariantPrice, locale);
  const max = range.maxVariantPrice
    ? formatMoney(range.maxVariantPrice, locale)
    : "";
  if (max && min !== max) return `${min} – ${max}`;
  return min;
}
