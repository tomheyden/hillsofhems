import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getValidSession } from "@/lib/auth/session";
import { resolveBuyerCompany } from "@/lib/b2b/context";
import { publicEnv } from "@/lib/shopify/env";

export const dynamic = "force-dynamic";

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("b2b");

  if (!publicEnv().NEXT_PUBLIC_B2B_ENABLED) notFound();

  const session = await getValidSession();
  if (!session) redirect(`/api/auth/login?return=/${locale}/account/company`);

  const buyer = await resolveBuyerCompany();
  if (!buyer) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-8">
      <header>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          {t("title")}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {buyer.company.name}
        </h1>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">{t("selectLocation")}</h2>
        <ul className="divide-y border-t border-b">
          {buyer.locations.map((loc) => (
            <li
              key={loc.id}
              className="py-3 flex items-center justify-between text-sm"
            >
              <span>{loc.name}</span>
              {loc.id === buyer.activeLocationId && (
                <span className="text-xs text-muted-foreground uppercase tracking-wider">
                  active
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
