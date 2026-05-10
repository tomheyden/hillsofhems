"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";

import { useRouter, usePathname } from "@/lib/i18n/navigation";

export function SearchInput({ defaultQuery = "" }: { defaultQuery?: string }) {
  const t = useTranslations("search");
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(defaultQuery);
  const [isPending, startTransition] = useTransition();
  const debounce = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (value) params.set("q", value);
      const next = `${pathname.startsWith("/search") ? pathname : "/search"}?${params}`;
      startTransition(() => router.replace(next));
    }, 250);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="relative max-w-2xl">
      <Search
        className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t("placeholder")}
        aria-label={t("placeholder")}
        className="w-full pl-9 pr-4 py-3 rounded-md border bg-background text-base"
        data-busy={isPending ? "true" : undefined}
      />
    </div>
  );
}
