import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { storefront } from "@/lib/shopify/client";
import { publicEnv } from "@/lib/shopify/env";
import { CollectionGrid } from "@/components/product/collection-grid";

type RouteParams = { locale: string; handle: string };

type Money = { amount: string | number; currencyCode: string };
type ProductCard = {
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

type CollectionResult = {
  id: string;
  handle: string;
  title: string;
  description?: string | null;
  seo?: { title?: string | null; description?: string | null } | null;
  products: {
    pageInfo: { hasNextPage: boolean; endCursor?: string | null };
    nodes: ProductCard[];
  };
} | null;

async function fetchCollection(handle: string, sortKey?: string, reverse?: boolean) {
  const sdk = storefront({ tags: [`collection:${handle}`] });
  try {
    const { collection } = (await sdk.getCollectionByHandle({
      handle,
      first: 48,
      sortKey: sortKey ?? "COLLECTION_DEFAULT",
      reverse: reverse ?? false,
    })) as { collection: CollectionResult };
    return collection;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { handle, locale } = await params;
  const collection = await fetchCollection(handle);
  if (!collection) return { title: "Not found" };
  const env = publicEnv();
  return {
    title: collection.seo?.title ?? collection.title,
    description:
      collection.seo?.description ??
      collection.description?.slice(0, 200) ??
      undefined,
    alternates: {
      canonical: `${env.NEXT_PUBLIC_SITE_URL}/${locale}/collections/${collection.handle}`,
      languages: {
        de: `/de/collections/${collection.handle}`,
        en: `/en/collections/${collection.handle}`,
      },
    },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const { handle, locale } = await params;
  const { sort } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("collection");

  const sortMap: Record<string, { sortKey: string; reverse: boolean }> = {
    priceAsc: { sortKey: "PRICE", reverse: false },
    priceDesc: { sortKey: "PRICE", reverse: true },
    newest: { sortKey: "CREATED", reverse: true },
    bestSelling: { sortKey: "BEST_SELLING", reverse: false },
  };
  const sortOpt = sort ? sortMap[sort] : undefined;
  const collection = await fetchCollection(
    handle,
    sortOpt?.sortKey,
    sortOpt?.reverse,
  );
  if (!collection) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-8">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {collection.title}
          </h1>
          {collection.description && (
            <p className="text-muted-foreground max-w-xl mt-2">
              {collection.description}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            {t("products", { count: collection.products.nodes.length })}
          </p>
        </div>

        <CollectionSort active={sort} />
      </header>

      {collection.products.nodes.length > 0 ? (
        <CollectionGrid
          products={collection.products.nodes}
          locale={locale}
        />
      ) : (
        <p className="text-muted-foreground py-20 text-center">
          {t("noResults")}
        </p>
      )}
    </div>
  );
}

function CollectionSort({ active }: { active?: string }) {
  // Server-rendered <form> so it works without JS. Submitting reloads the
  // page with ?sort=... applied.
  const options: { value: string; key: string }[] = [
    { value: "", key: "relevance" },
    { value: "priceAsc", key: "priceAsc" },
    { value: "priceDesc", key: "priceDesc" },
    { value: "newest", key: "newest" },
    { value: "bestSelling", key: "bestSelling" },
  ];
  return (
    <form method="get" className="flex items-center gap-2 text-sm">
      <label htmlFor="sort" className="text-muted-foreground">
        Sort
      </label>
      <select
        id="sort"
        name="sort"
        defaultValue={active ?? ""}
        className="border rounded-md px-2 py-1 bg-background"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.key}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="text-xs underline text-muted-foreground"
      >
        apply
      </button>
    </form>
  );
}
