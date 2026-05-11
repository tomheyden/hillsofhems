import { describe, expect, it } from "vitest";

import {
  defaultLocale,
  isLocale,
  locales,
  localeShopifyContext,
} from "@/lib/i18n/config";

describe("i18n config", () => {
  it("exposes de + en with de as default", () => {
    expect(locales).toEqual(["de", "en"]);
    expect(defaultLocale).toBe("de");
  });

  it("isLocale narrows valid strings", () => {
    expect(isLocale("de")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale("")).toBe(false);
  });

  it("Shopify context maps both locales to DE country", () => {
    expect(localeShopifyContext.de.country).toBe("DE");
    expect(localeShopifyContext.en.country).toBe("DE");
    expect(localeShopifyContext.de.language).toBe("DE");
    expect(localeShopifyContext.en.language).toBe("EN");
  });
});
