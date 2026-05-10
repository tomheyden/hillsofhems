import "server-only";

import { publicEnv } from "@/lib/shopify/env";
import { resolveBuyerCompany } from "./context";

// ─────────────────────────────────────────────────────────────────────────────
// B2B pricing helpers.
//
// Shopify returns B2B prices automatically once the cart has a
// companyLocationId set — so the only thing we need to do at read time is
// keep the cart's buyer identity in sync with the resolved company location.
//
// This helper is a no-op when NEXT_PUBLIC_B2B_ENABLED=false so callers can
// fire it unconditionally on cart mutations.
// ─────────────────────────────────────────────────────────────────────────────

import { updateBuyerIdentity } from "@/lib/shopify/cart";

export async function applyB2BBuyerIdentity(cartId: string) {
  if (!publicEnv().NEXT_PUBLIC_B2B_ENABLED) return;
  const buyer = await resolveBuyerCompany();
  if (!buyer) return;
  await updateBuyerIdentity(cartId, {
    companyLocationId: buyer.activeLocationId,
  });
}
