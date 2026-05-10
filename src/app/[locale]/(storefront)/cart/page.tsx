import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getCart } from "@/lib/shopify/cart";
import { CartLineItem, type CartLine } from "@/components/cart/cart-line-item";
import { CartSummary } from "@/components/cart/cart-summary";
import { Link } from "@/lib/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function CartPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cart");
  const store = await cookies();
  const cartId = store.get("hoh_cart")?.value;
  const cart = cartId ? await getCart(cartId) : null;
  const lines = (cart?.lines.nodes ?? []) as unknown as CartLine[];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 grid gap-12 lg:grid-cols-[1fr_320px]">
      <section aria-labelledby="cart-title" className="space-y-4">
        <h1 id="cart-title" className="text-2xl font-semibold tracking-tight">
          {t("title")}
        </h1>
        {lines.length === 0 ? (
          <div className="py-20 text-center space-y-4">
            <p className="text-lg">{t("empty")}</p>
            <p className="text-sm text-muted-foreground">{t("emptyHint")}</p>
            <Link
              href="/collections/all"
              className={buttonVariants({ variant: "default" })}
            >
              {t("continueShopping")}
            </Link>
          </div>
        ) : (
          <ul className="divide-y border-t" role="list">
            {lines.map((line) => (
              <CartLineItem key={line.id} line={line} />
            ))}
          </ul>
        )}
      </section>

      {lines.length > 0 && cart && (
        <aside className="space-y-4 lg:sticky lg:top-20 self-start">
          <CartSummary cost={cart.cost} locale={locale} />
          <a
            href={cart.checkoutUrl}
            className={`${buttonVariants({ size: "lg" })} w-full`}
            rel="nofollow"
          >
            {t("checkout")}
          </a>
        </aside>
      )}
    </div>
  );
}
