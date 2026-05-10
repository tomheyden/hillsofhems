import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getValidSession } from "@/lib/auth/session";
import { resolveBuyerCompany } from "@/lib/b2b/context";
import { Link } from "@/lib/i18n/navigation";
import { publicEnv } from "@/lib/shopify/env";

export const dynamic = "force-dynamic";

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");

  const session = await getValidSession();
  if (!session) {
    redirect(`/api/auth/login?return=/${locale}/account`);
  }

  const buyer = await resolveBuyerCompany();
  const env = publicEnv();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>

      {buyer && (
        <section className="rounded-lg border p-4 space-y-1">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            {t("company")}
          </p>
          <p className="font-medium">{buyer.company.name}</p>
        </section>
      )}

      <nav aria-label="Account" className="grid sm:grid-cols-2 gap-3">
        <Link
          href="/account/orders"
          className="rounded-lg border p-4 hover:bg-muted"
        >
          <p className="font-medium">{t("orders")}</p>
          <p className="text-sm text-muted-foreground">{t("noOrders")}</p>
        </Link>

        {env.NEXT_PUBLIC_B2B_ENABLED && (
          <Link
            href="/account/company"
            className="rounded-lg border p-4 hover:bg-muted"
          >
            <p className="font-medium">{t("company")}</p>
            <p className="text-sm text-muted-foreground">
              {buyer?.company.name ?? "—"}
            </p>
          </Link>
        )}
      </nav>

      <form action="/api/auth/logout" method="get">
        <button
          type="submit"
          className="text-sm text-muted-foreground hover:text-foreground underline"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
