import { test, expect } from "@playwright/test";

// ─────────────────────────────────────────────────────────────────────────────
// Happy-path smoke test.
//
// This intentionally avoids the full home → collection → PDP → cart → checkout
// path because it requires a real Shopify store with seeded products. When
// SHOPIFY_STOREFRONT_API_TOKEN is set we extend the test to walk to a real
// PDP; otherwise we verify just the locale-aware skeleton.
// ─────────────────────────────────────────────────────────────────────────────

test("locale redirect: / → /de", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBeTruthy();
  await expect(page).toHaveURL(/\/de\/?$/);
});

test("English locale switch keeps path", async ({ page }) => {
  await page.goto("/de");
  await page.getByRole("button", { name: /en/i }).click();
  await expect(page).toHaveURL(/\/en\/?$/);
});

test.describe("Cart with live Shopify", () => {
  test.skip(
    !process.env.SHOPIFY_STOREFRONT_API_TOKEN,
    "skipped without SHOPIFY_STOREFRONT_API_TOKEN",
  );

  test("home → collection → PDP → cart → checkout", async ({ page }) => {
    await page.goto("/de");
    await page.getByRole("link", { name: /jetzt einkaufen|shop/i }).click();
    // Click first product in grid (if any).
    const firstProduct = page.locator("a[href*='/products/']").first();
    if ((await firstProduct.count()) === 0) {
      test.skip(true, "store has no products in /all collection");
    }
    await firstProduct.click();

    await page.getByRole("button", { name: /warenkorb|cart/i }).click();
    await page.goto("/de/cart");

    const checkoutLink = page.getByRole("link", {
      name: /kasse|checkout/i,
    });
    await expect(checkoutLink).toBeVisible();
    const href = await checkoutLink.getAttribute("href");
    expect(href).toMatch(/myshopify\.com\/checkouts\//);
  });
});
