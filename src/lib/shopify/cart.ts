import "server-only";

import { storefront } from "./client";

// ─────────────────────────────────────────────────────────────────────────────
// Server-only cart helpers. Wraps the Storefront SDK so Server Actions don't
// have to know about the underlying GraphQL shape, and so we keep a single
// place where cart-related Next.js cache tags are added/invalidated.
// ─────────────────────────────────────────────────────────────────────────────

type CartLineInput = { merchandiseId: string; quantity: number };
type CartLineUpdate = { id: string; quantity: number };

type ShopifyCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    subtotalAmount: { amount: string; currencyCode: string };
    totalAmount: { amount: string; currencyCode: string };
  };
  lines: { nodes: unknown[] };
};

const tag = (id?: string) => (id ? [`cart:${id}`, "cart"] : ["cart"]);

export async function ensureCart(
  existingCartId?: string,
): Promise<ShopifyCart> {
  if (existingCartId) {
    try {
      const sdk = storefront({ tags: tag(existingCartId) });
      const { cart } = (await sdk.getCart({ id: existingCartId })) as {
        cart: ShopifyCart | null;
      };
      if (cart) return cart;
    } catch {
      // fall through to create
    }
  }
  const sdk = storefront({ tags: tag() });
  const { cartCreate } = (await sdk.cartCreate({ input: {} })) as {
    cartCreate: {
      cart: ShopifyCart;
      userErrors: { message: string }[];
    };
  };
  if (cartCreate.userErrors?.length) {
    throw new Error(cartCreate.userErrors[0].message);
  }
  return cartCreate.cart;
}

export async function addLines(cartId: string, lines: CartLineInput[]) {
  const sdk = storefront({ tags: tag(cartId) });
  return sdk.cartLinesAdd({ cartId, lines });
}

export async function updateLines(cartId: string, lines: CartLineUpdate[]) {
  const sdk = storefront({ tags: tag(cartId) });
  return sdk.cartLinesUpdate({ cartId, lines });
}

export async function removeLines(cartId: string, lineIds: string[]) {
  const sdk = storefront({ tags: tag(cartId) });
  return sdk.cartLinesRemove({ cartId, lineIds });
}

export async function updateBuyerIdentity(
  cartId: string,
  buyerIdentity: {
    countryCode?: string;
    customerAccessToken?: string;
    email?: string;
    companyLocationId?: string;
  },
) {
  const sdk = storefront({ tags: tag(cartId) });
  return sdk.cartBuyerIdentityUpdate({ cartId, buyerIdentity });
}

export async function getCart(cartId: string): Promise<ShopifyCart | null> {
  try {
    const sdk = storefront({ tags: tag(cartId) });
    const { cart } = (await sdk.getCart({ id: cartId })) as {
      cart: ShopifyCart | null;
    };
    return cart ?? null;
  } catch {
    return null;
  }
}
