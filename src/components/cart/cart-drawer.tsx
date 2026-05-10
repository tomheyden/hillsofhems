"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link } from "@/lib/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";

type Props = {
  quantity: number;
};

// Lightweight drawer: shows count + "go to cart". Full cart UI lives at
// /[locale]/cart for SSR and shareable URLs. The Sheet renders inert until
// the trigger is interacted with, so we don't pay for it on every page.
export function CartDrawer({ quantity }: Props) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("cart");
  const nav = useTranslations("nav");

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={nav("cart")}
        className="relative rounded-md p-2 hover:bg-muted"
      >
        <ShoppingBag className="size-4" aria-hidden />
        {quantity > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-4 h-4 rounded-full bg-foreground text-background text-[10px] leading-4 px-1 text-center"
            aria-label={`${quantity} items`}
          >
            {quantity}
          </span>
        )}
      </SheetTrigger>
      <SheetContent side="right" className="w-90 max-w-[90vw]">
        <SheetHeader>
          <SheetTitle>{t("title")}</SheetTitle>
        </SheetHeader>
        <div className="px-4 pb-6 space-y-4">
          {quantity === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              {t("empty")}
            </p>
          ) : (
            <p className="text-sm">
              {t("subtotal")}:{" "}
              <span className="font-medium">{quantity} items</span>
            </p>
          )}
          <Link
            href="/cart"
            onClick={() => setOpen(false)}
            className={buttonVariants({ variant: "default" })}
          >
            {t("title")}
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
