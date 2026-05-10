import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Search, User } from "lucide-react";

import { Link } from "@/lib/i18n/navigation";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { getCart } from "@/lib/shopify/cart";

async function readCartQuantity(): Promise<number> {
  const store = await cookies();
  const id = store.get("hoh_cart")?.value;
  if (!id) return 0;
  const cart = await getCart(id);
  return cart?.totalQuantity ?? 0;
}

export async function SiteHeader() {
  const t = await getTranslations("nav");
  const quantity = await readCartQuantity();

  return (
    <header className="border-b sticky top-0 bg-background/80 backdrop-blur z-40">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-foreground focus:text-background focus:px-3 focus:py-2"
      >
        {t("skipToContent")}
      </a>
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="text-base font-semibold tracking-tight"
          aria-label={t("home")}
        >
          Hills of Hems
        </Link>

        <nav
          className="hidden md:flex items-center gap-6 text-sm text-muted-foreground ml-6"
          aria-label="Primary"
        >
          <Link href="/collections/all" className="hover:text-foreground">
            {t("shop")}
          </Link>
          <Link href="/collections" className="hover:text-foreground">
            {t("collections")}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/search"
            aria-label={t("search")}
            className="rounded-md p-2 hover:bg-muted"
          >
            <Search className="size-4" aria-hidden />
          </Link>
          <Link
            href="/account"
            aria-label={t("account")}
            className="rounded-md p-2 hover:bg-muted"
          >
            <User className="size-4" aria-hidden />
          </Link>
          <CartDrawer quantity={quantity} />
          <LocaleSwitcher />
        </div>
      </div>
    </header>
  );
}
