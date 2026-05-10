import { getTranslations, setRequestLocale } from "next-intl/server";

import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

import { QuoteForm } from "./quote-form";

export const dynamic = "force-dynamic";

export default async function QuotePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("b2b");

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16 space-y-8">
          <header className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("title")}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              {t("quoteTitle")}
            </h1>
            <p className="text-muted-foreground">{t("quoteDescription")}</p>
          </header>
          <QuoteForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
