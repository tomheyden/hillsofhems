"use client";

import Image from "next/image";
import { useTransition, useOptimistic } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus, X } from "lucide-react";

import { Link } from "@/lib/i18n/navigation";
import { formatMoney } from "@/lib/utils/format";
import { removeLineAction, updateLineAction } from "@/components/cart/actions";

export type CartLine = {
  id: string;
  quantity: number;
  cost: {
    totalAmount: { amount: string; currencyCode: string };
    amountPerQuantity: { amount: string; currencyCode: string };
  };
  merchandise: {
    id: string;
    title: string;
    image?: {
      url: string;
      altText?: string | null;
      width?: number | null;
      height?: number | null;
    } | null;
    product: { handle: string; title: string };
    selectedOptions: { name: string; value: string }[];
  };
};

export function CartLineItem({ line }: { line: CartLine }) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const [optimisticQty, setOptimisticQty] = useOptimistic(line.quantity);
  const [pending, startTransition] = useTransition();

  function setQuantity(next: number) {
    if (next < 1) return remove();
    startTransition(async () => {
      setOptimisticQty(next);
      await updateLineAction({ lineId: line.id, quantity: next });
    });
  }

  function remove() {
    startTransition(async () => {
      setOptimisticQty(0);
      await removeLineAction({ lineId: line.id });
    });
  }

  const optionLabel = line.merchandise.selectedOptions
    .map((o) => o.value)
    .join(" · ");

  return (
    <li className="flex gap-4 py-4" data-pending={pending ? "true" : undefined}>
      <Link
        href={`/products/${line.merchandise.product.handle}`}
        className="flex-shrink-0 size-20 relative bg-muted rounded overflow-hidden"
        aria-label={line.merchandise.product.title}
      >
        {line.merchandise.image?.url && (
          <Image
            src={line.merchandise.image.url}
            alt={
              line.merchandise.image.altText ?? line.merchandise.product.title
            }
            fill
            sizes="80px"
            className="object-cover"
          />
        )}
      </Link>

      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/products/${line.merchandise.product.handle}`}
              className="text-sm font-medium leading-tight"
            >
              {line.merchandise.product.title}
            </Link>
            {optionLabel && (
              <p className="text-xs text-muted-foreground">{optionLabel}</p>
            )}
          </div>
          <button
            type="button"
            onClick={remove}
            aria-label={t("remove")}
            className="p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="mt-auto flex items-end justify-between">
          <div
            className="inline-flex items-center border rounded-md"
            role="group"
            aria-label={t("quantity")}
          >
            <button
              type="button"
              onClick={() => setQuantity(optimisticQty - 1)}
              aria-label={`${t("quantity")} -`}
              className="p-1.5 hover:bg-muted"
              disabled={pending}
            >
              <Minus className="size-3" aria-hidden />
            </button>
            <span className="px-2 text-sm tabular-nums min-w-[2ch] text-center">
              {optimisticQty}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(optimisticQty + 1)}
              aria-label={`${t("quantity")} +`}
              className="p-1.5 hover:bg-muted"
              disabled={pending}
            >
              <Plus className="size-3" aria-hidden />
            </button>
          </div>
          <span className="text-sm tabular-nums">
            {formatMoney(line.cost.totalAmount, locale)}
          </span>
        </div>
      </div>
    </li>
  );
}
