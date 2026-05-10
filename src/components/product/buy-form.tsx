"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { addToCartAction } from "@/components/cart/actions";
import {
  VariantSelector,
  type Variant,
} from "@/components/product/variant-selector";

type Props = {
  options: { name: string; values: string[] }[];
  variants: Variant[];
};

export function BuyForm({ options, variants }: Props) {
  const t = useTranslations("product");
  const initial = variants.find((v) => v.availableForSale) ?? variants[0];
  const [selected, setSelected] = useState<Variant | undefined>(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function add() {
    if (!selected) return;
    setError(null);
    const merchandiseId = selected.id;
    startTransition(async () => {
      const result = await addToCartAction({ merchandiseId, quantity: 1 });
      if (result?.error) setError(result.error);
    });
  }

  const disabled =
    !selected || !selected.availableForSale || pending;

  return (
    <div className="space-y-6">
      <VariantSelector
        options={options}
        variants={variants}
        onSelect={setSelected}
      />
      <Button
        size="lg"
        className="w-full"
        onClick={add}
        disabled={disabled}
        aria-busy={pending}
      >
        {pending
          ? t("adding")
          : selected?.availableForSale
            ? t("addToCart")
            : t("outOfStock")}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
