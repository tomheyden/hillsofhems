import { getTranslations } from "next-intl/server";

import { formatMoney } from "@/lib/utils/format";

type Money = { amount: string; currencyCode: string };

type Props = {
  cost: {
    subtotalAmount: Money;
    totalAmount: Money;
    totalTaxAmount?: Money | null;
  };
  locale: string;
};

export async function CartSummary({ cost, locale }: Props) {
  const t = await getTranslations("cart");
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">{t("subtotal")}</dt>
        <dd className="tabular-nums">
          {formatMoney(cost.subtotalAmount, locale)}
        </dd>
      </div>
      {cost.totalTaxAmount && (
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t("tax")}</dt>
          <dd className="tabular-nums">
            {formatMoney(cost.totalTaxAmount, locale)}
          </dd>
        </div>
      )}
      <div className="flex justify-between text-muted-foreground text-xs">
        <dt>{t("shipping")}</dt>
        <dd>{t("shippingNote")}</dd>
      </div>
      <div className="flex justify-between border-t pt-3 font-semibold">
        <dt>{t("total")}</dt>
        <dd className="tabular-nums">
          {formatMoney(cost.totalAmount, locale)}
        </dd>
      </div>
    </dl>
  );
}
