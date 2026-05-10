import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getValidSession } from "@/lib/auth/session";
import { customerGraphQL } from "@/lib/shopify/customer-account";

export const dynamic = "force-dynamic";

type Order = {
  id: string;
  number: number;
  processedAt: string;
  financialStatus: string;
  totalPrice: { amount: string; currencyCode: string };
};

async function fetchOrders(): Promise<Order[]> {
  const session = await import("@/lib/auth/session").then((m) => m.getValidSession());
  if (!session) return [];
  try {
    const client = customerGraphQL(session);
    const data = (await client.request(`
      query CustomerOrders {
        customer {
          orders(first: 25) {
            edges {
              node {
                id
                number
                processedAt
                financialStatus
                totalPrice { amount currencyCode }
              }
            }
          }
        }
      }
    `)) as {
      customer: { orders: { edges: { node: Order }[] } };
    };
    return data.customer.orders.edges.map((e) => e.node);
  } catch {
    return [];
  }
}

export default async function OrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");

  const session = await getValidSession();
  if (!session) redirect(`/api/auth/login?return=/${locale}/account/orders`);

  const orders = await fetchOrders();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("orders")}</h1>
      {orders.length === 0 ? (
        <p className="text-muted-foreground py-20 text-center">
          {t("noOrders")}
        </p>
      ) : (
        <ul className="divide-y border-t" role="list">
          {orders.map((order) => (
            <li
              key={order.id}
              className="py-4 flex items-center justify-between text-sm"
            >
              <div>
                <p className="font-medium">
                  {t("orderNumber", { number: order.number })}
                </p>
                <p className="text-muted-foreground">
                  {t("orderDate", {
                    date: new Date(order.processedAt).toLocaleDateString(
                      locale === "de" ? "de-DE" : "en-GB",
                    ),
                  })}
                </p>
              </div>
              <div className="text-right">
                <p className="tabular-nums">
                  {new Intl.NumberFormat(
                    locale === "de" ? "de-DE" : "en-GB",
                    {
                      style: "currency",
                      currency: order.totalPrice.currencyCode,
                    },
                  ).format(parseFloat(order.totalPrice.amount))}
                </p>
                <p className="text-xs text-muted-foreground">
                  {order.financialStatus}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
