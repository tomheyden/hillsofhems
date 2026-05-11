import { describe, expect, it, vi, beforeEach } from "vitest";

// We swap modules at test time so we can flip the feature flag.
beforeEach(() => {
  vi.resetModules();
  process.env.SHOPIFY_STORE_DOMAIN = "test.myshopify.com";
  process.env.SHOPIFY_STOREFRONT_API_TOKEN = "test-token";
});

describe("B2B pricing helper", () => {
  it("is a no-op when NEXT_PUBLIC_B2B_ENABLED is false", async () => {
    process.env.NEXT_PUBLIC_B2B_ENABLED = "false";

    // Mock the modules that would otherwise hit Shopify.
    vi.doMock("@/lib/shopify/cart", () => ({
      updateBuyerIdentity: vi.fn(),
    }));
    vi.doMock("@/lib/b2b/context", () => ({
      resolveBuyerCompany: vi.fn().mockResolvedValue({
        company: { id: "c1", name: "X" },
        locations: [{ id: "l1", name: "HQ" }],
        activeLocationId: "l1",
      }),
    }));

    const { applyB2BBuyerIdentity } = await import("@/lib/b2b/pricing");
    const cart = await import("@/lib/shopify/cart");

    await applyB2BBuyerIdentity("cart-id");
    expect(cart.updateBuyerIdentity).not.toHaveBeenCalled();
  });

  it("forwards companyLocationId when B2B is enabled and buyer resolves", async () => {
    process.env.NEXT_PUBLIC_B2B_ENABLED = "true";

    const updateBuyerIdentity = vi.fn().mockResolvedValue({});
    vi.doMock("@/lib/shopify/cart", () => ({ updateBuyerIdentity }));
    vi.doMock("@/lib/b2b/context", () => ({
      resolveBuyerCompany: vi.fn().mockResolvedValue({
        company: { id: "c1", name: "X" },
        locations: [{ id: "loc-42", name: "HQ" }],
        activeLocationId: "loc-42",
      }),
    }));

    const { applyB2BBuyerIdentity } = await import("@/lib/b2b/pricing");
    await applyB2BBuyerIdentity("cart-id");
    expect(updateBuyerIdentity).toHaveBeenCalledWith("cart-id", {
      companyLocationId: "loc-42",
    });
  });
});
