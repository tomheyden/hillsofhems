import { getTranslations, setRequestLocale } from "next-intl/server";

import { storefront } from "@/lib/shopify/client";
import { CollectionGrid } from "@/components/product/collection-grid";
import { SearchInput } from "@/components/product/search-input";

type Money = { amount: string | number; currencyCode: string };
type ProductCardData = {
  id: string;
  handle: string;
  title: string;
  vendor?: string | null;
  featuredImage?: {
    url: string;
    altText?: string | null;
    width?: number | null;
    height?: number | null;
  } | null;
  priceRange: { minVariantPrice: Money; maxVariantPrice?: Money };
};

async function runSearch(query: string) {
  if (!query) return { nodes: [] as ProductCardData[], totalCount: 0 };
  try {
    const sdk = storefront();
    const { search } = (await sdk.searchProducts({
      query,
      first: 36,
    })) as {
      search: { totalCount: number; nodes: ProductCardData[] };
    };
    return search;
  } catch {
    return { nodes: [] as ProductCardData[], totalCount: 0 };
  }
}

export const dynamic = "force-dynamic";

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { q = "" } = await searchParams;
  const t = await getTranslations("search");
  const result = await runSearch(q.trim());

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-8">
      <h1 className="sr-only">{t("placeholder")}</h1>
      <SearchInput defaultQuery={q} />

      {q ? (
        result.nodes.length > 0 ? (
          <>
            <p className="text-sm text-muted-foreground">
              {t("resultsFor", { query: q })}
            </p>
            <CollectionGrid products={result.nodes} locale={locale} />
          </>
        ) : (
          <p className="py-16 text-center text-muted-foreground">
            {t("noResults", { query: q })}
          </p>
        )
      ) : null}
    </div>
  );
}
