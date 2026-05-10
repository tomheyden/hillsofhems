"use server";

// ─────────────────────────────────────────────────────────────────────────────
// Cart Server Actions.
//
// This file is the public surface that client components import for cart
// mutations. The real Shopify wiring lives in lib/shopify/cart.ts (added in
// Step E) — keeping it here in components/cart/ means we can revalidate
// /cart and the header drawer in one place.
// ─────────────────────────────────────────────────────────────────────────────

import { updateTag } from "next/cache";
import { cookies } from "next/headers";

import {
  addLines,
  ensureCart,
  removeLines,
  updateLines,
} from "@/lib/shopify/cart";

const CART_COOKIE = "hoh_cart";
const CART_TAG = "cart";

type ActionResult = { ok: true } | { ok: false; error: string };

function ok(): ActionResult {
  return { ok: true };
}

function fail(error: string): ActionResult {
  return { ok: false, error };
}

export async function addToCartAction(input: {
  merchandiseId: string;
  quantity?: number;
}): Promise<ActionResult & { error?: string }> {
  try {
    const store = await cookies();
    const cartId = store.get(CART_COOKIE)?.value || undefined;
    const cart = await ensureCart(cartId);
    await addLines(cart.id, [
      { merchandiseId: input.merchandiseId, quantity: input.quantity ?? 1 },
    ]);
    if (cart.id !== cartId) {
      store.set(CART_COOKIE, cart.id, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    updateTag(CART_TAG);
    return ok();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Cart error";
    return fail(msg);
  }
}

export async function updateLineAction(input: {
  lineId: string;
  quantity: number;
}): Promise<ActionResult & { error?: string }> {
  try {
    const store = await cookies();
    const cartId = store.get(CART_COOKIE)?.value;
    if (!cartId) return fail("No cart");
    await updateLines(cartId, [{ id: input.lineId, quantity: input.quantity }]);
    updateTag(CART_TAG);
    return ok();
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Cart error");
  }
}

export async function removeLineAction(input: {
  lineId: string;
}): Promise<ActionResult & { error?: string }> {
  try {
    const store = await cookies();
    const cartId = store.get(CART_COOKIE)?.value;
    if (!cartId) return fail("No cart");
    await removeLines(cartId, [input.lineId]);
    updateTag(CART_TAG);
    return ok();
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Cart error");
  }
}
