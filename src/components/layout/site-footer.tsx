import { getTranslations } from "next-intl/server";

import { Link } from "@/lib/i18n/navigation";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 grid gap-8 md:grid-cols-3 text-sm">
        <div className="space-y-2">
          <div className="font-semibold tracking-tight">Hills of Hems</div>
          <p className="text-muted-foreground">{t("copyright", { year })}</p>
        </div>
        <nav aria-label="Footer" className="space-y-2">
          <Link
            href="/pages/imprint"
            className="block text-muted-foreground hover:text-foreground"
          >
            {t("imprint")}
          </Link>
          <Link
            href="/pages/privacy"
            className="block text-muted-foreground hover:text-foreground"
          >
            {t("privacy")}
          </Link>
          <Link
            href="/pages/terms"
            className="block text-muted-foreground hover:text-foreground"
          >
            {t("terms")}
          </Link>
          <Link
            href="/pages/shipping"
            className="block text-muted-foreground hover:text-foreground"
          >
            {t("shipping")}
          </Link>
        </nav>
        <div className="text-muted-foreground space-y-1">
          <p>Hills of Hems</p>
          <p>Made in EU · EUR</p>
        </div>
      </div>
    </footer>
  );
}
