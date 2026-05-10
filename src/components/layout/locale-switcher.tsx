"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";

import { locales, type Locale } from "@/lib/i18n/config";
import { usePathname, useRouter } from "@/lib/i18n/navigation";

export function LocaleSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const active = useLocale() as Locale;
  const [isPending, startTransition] = useTransition();

  function switchTo(locale: Locale) {
    if (locale === active) return;
    startTransition(() => {
      // Replace so users don't accumulate locale toggles in their history.
      router.replace(pathname, { locale });
    });
  }

  return (
    <div
      className="flex items-center gap-0.5 text-xs uppercase tracking-wider"
      aria-label="Language switcher"
      role="group"
    >
      {locales.map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => switchTo(locale)}
          disabled={isPending}
          aria-current={active === locale ? "true" : undefined}
          className={
            "rounded px-2 py-1 transition-colors " +
            (active === locale
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground")
          }
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
