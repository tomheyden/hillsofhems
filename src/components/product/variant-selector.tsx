"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import { formatMoney } from "@/lib/utils/format";
import { useLocale } from "next-intl";

type Money = { amount: string | number; currencyCode: string };

export type Variant = {
  id: string;
  title: string;
  sku?: string | null;
  availableForSale: boolean;
  quantityAvailable?: number | null;
  selectedOptions: { name: string; value: string }[];
  price: Money;
  compareAtPrice?: Money | null;
};

type Option = {
  id?: string;
  name: string;
  values: string[];
};

type Props = {
  options: Option[];
  variants: Variant[];
  onSelect: (variant: Variant | undefined) => void;
};

function pickVariant(
  variants: Variant[],
  selected: Record<string, string>,
): Variant | undefined {
  return variants.find((v) =>
    v.selectedOptions.every((o) => selected[o.name] === o.value),
  );
}

export function VariantSelector({ options, variants, onSelect }: Props) {
  const locale = useLocale();
  const t = useTranslations("product");

  const initial = useMemo<Record<string, string>>(() => {
    const first =
      variants.find((v) => v.availableForSale) ?? variants[0];
    if (!first) return {};
    return Object.fromEntries(
      first.selectedOptions.map((o) => [o.name, o.value]),
    );
  }, [variants]);

  const [selected, setSelected] = useState<Record<string, string>>(initial);

  function setOption(name: string, value: string) {
    const next = { ...selected, [name]: value };
    setSelected(next);
    onSelect(pickVariant(variants, next));
  }

  const current = pickVariant(variants, selected);

  return (
    <div className="space-y-5">
      {options.map((opt) => (
        <fieldset key={opt.name} className="space-y-2">
          <legend className="text-sm font-medium">{opt.name}</legend>
          <div className="flex flex-wrap gap-2">
            {opt.values.map((value) => {
              const isActive = selected[opt.name] === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setOption(opt.name, value)}
                  aria-pressed={isActive}
                  className={
                    "px-3 py-1.5 rounded-md border text-sm transition " +
                    (isActive
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:bg-muted")
                  }
                >
                  {value}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="pt-2 text-sm">
        {current ? (
          <>
            <span className="font-medium tabular-nums">
              {formatMoney(current.price, locale)}
            </span>
            {current.compareAtPrice && (
              <span className="ml-2 line-through text-muted-foreground tabular-nums">
                {formatMoney(current.compareAtPrice, locale)}
              </span>
            )}
            {!current.availableForSale && (
              <span className="ml-3 text-destructive">{t("outOfStock")}</span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">{t("selectVariant")}</span>
        )}
      </div>
    </div>
  );
}
