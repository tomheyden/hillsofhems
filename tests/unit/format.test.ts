import { describe, expect, it, beforeAll } from "vitest";

beforeAll(() => {
  process.env.NEXT_PUBLIC_CURRENCY = "EUR";
  process.env.SHOPIFY_STORE_DOMAIN = "test.myshopify.com";
  process.env.SHOPIFY_STOREFRONT_API_TOKEN = "test-token";
});

describe("formatMoney", () => {
  it("formats EUR in German locale", async () => {
    const { formatMoney } = await import("@/lib/utils/format");
    const out = formatMoney({ amount: "49.90", currencyCode: "EUR" }, "de");
    // German uses comma decimal + non-breaking space; do a loose match.
    expect(out).toMatch(/49,90/);
    expect(out).toMatch(/€/);
  });

  it("formats EUR in English locale", async () => {
    const { formatMoney } = await import("@/lib/utils/format");
    const out = formatMoney({ amount: 49.9, currencyCode: "EUR" }, "en");
    expect(out).toMatch(/49\.90/);
    expect(out).toMatch(/€/);
  });

  it("returns empty string for null/undefined", async () => {
    const { formatMoney } = await import("@/lib/utils/format");
    expect(formatMoney(null, "de")).toBe("");
    expect(formatMoney(undefined, "de")).toBe("");
  });

  it("returns empty string for invalid amount", async () => {
    const { formatMoney } = await import("@/lib/utils/format");
    expect(
      formatMoney({ amount: "not-a-number", currencyCode: "EUR" }, "de"),
    ).toBe("");
  });
});

describe("formatPriceRange", () => {
  it("returns single price when min === max", async () => {
    const { formatPriceRange } = await import("@/lib/utils/format");
    const out = formatPriceRange(
      {
        minVariantPrice: { amount: "10.00", currencyCode: "EUR" },
        maxVariantPrice: { amount: "10.00", currencyCode: "EUR" },
      },
      "de",
    );
    expect(out).not.toMatch(/–/);
  });

  it("returns a range when min !== max", async () => {
    const { formatPriceRange } = await import("@/lib/utils/format");
    const out = formatPriceRange(
      {
        minVariantPrice: { amount: "10.00", currencyCode: "EUR" },
        maxVariantPrice: { amount: "20.00", currencyCode: "EUR" },
      },
      "de",
    );
    expect(out).toMatch(/–/);
  });
});
