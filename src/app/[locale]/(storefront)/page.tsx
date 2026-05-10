import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/lib/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";

export const revalidate = 3600;

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <section className="flex-1 flex items-center justify-center px-6 py-24">
      <div className="max-w-2xl text-center space-y-6">
        <p className="uppercase tracking-[0.2em] text-xs text-muted-foreground">
          Hills of Hems
        </p>
        <h1 className="text-5xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-lg text-muted-foreground">{t("tagline")}</p>
        <div className="pt-4">
          <Link
            href="/collections/all"
            className={buttonVariants({ size: "lg" })}
          >
            {t("shopNow")}
          </Link>
        </div>
      </div>
    </section>
  );
}
