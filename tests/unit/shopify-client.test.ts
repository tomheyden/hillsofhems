import { describe, expect, it, beforeEach, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  process.env.SHOPIFY_STORE_DOMAIN = "test.myshopify.com";
  process.env.SHOPIFY_STOREFRONT_API_TOKEN = "test-token";
  process.env.SHOPIFY_STOREFRONT_API_VERSION = "2025-01";
});

describe("Storefront client", () => {
  it("posts to the Storefront endpoint with the token header", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { shop: { name: "Hills" } } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const { rawStorefront } = await import("@/lib/shopify/client");
    const client = rawStorefront({ tags: ["product:abc"] });
    await client.request(`query { shop { name } }`);

    expect(fetchSpy).toHaveBeenCalled();
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain(
      "test.myshopify.com/api/2025-01/graphql.json",
    );
    // graphql-request may pass headers as Headers, [string, string][], or
    // Record<string, string>. Normalize before asserting.
    const raw = init?.headers as
      | Headers
      | [string, string][]
      | Record<string, string>
      | undefined;
    let token: string | null = null;
    if (raw instanceof Headers) {
      token = raw.get("X-Shopify-Storefront-Access-Token");
    } else if (Array.isArray(raw)) {
      token =
        raw.find(
          ([k]) => k.toLowerCase() === "x-shopify-storefront-access-token",
        )?.[1] ?? null;
    } else if (raw) {
      token =
        raw["X-Shopify-Storefront-Access-Token"] ??
        raw["x-shopify-storefront-access-token"] ??
        null;
    }
    expect(token).toBe("test-token");
    fetchSpy.mockRestore();
  });

  it("SDK proxy throws a helpful error when codegen hasn't run", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));
    const { storefront } = await import("@/lib/shopify/client");
    const sdk = storefront();
    await expect(sdk.getShop()).rejects.toThrow(/pnpm codegen/);
    fetchSpy.mockRestore();
  });
});
