import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { storefront } from "@/lib/shopify/client";
import { publicEnv } from "@/lib/shopify/env";
import { ProductGallery } from "@/components/product/product-gallery";
import { BuyForm } from "@/components/product/buy-form";
import { formatPriceRange } from "@/lib/utils/format";

type RouteParams = { locale: string; handle: string };

async function fetchProduct(handle: string) {
  const sdk = storefront({ tags: [`product:${handle}`] });
  try {
    const { product } = (await sdk.getProductByHandle({ handle })) as {
      product: ProductDetail | null;
    };
    return product;
  } catch {
    return null;
  }
}

type Money = { amount: string | number; currencyCode: string };

type ProductDetail = {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml: string;
  vendor?: string | null;
  productType?: string | null;
  availableForSale: boolean;
  tags?: string[];
  seo?: { title?: string | null; description?: string | null } | null;
  options: { id?: string; name: string; values: string[] }[];
  priceRange: {
    minVariantPrice: Money;
    maxVariantPrice?: Money;
  };
  images: {
    nodes: {
      id?: string | null;
      url: string;
      altText?: string | null;
      width?: number | null;
      height?: number | null;
    }[];
  };
  variants: {
    nodes: {
      id: string;
      title: string;
      sku?: string | null;
      availableForSale: boolean;
      quantityAvailable?: number | null;
      selectedOptions: { name: string; value: string }[];
      price: Money;
      compareAtPrice?: Money | null;
    }[];
  };
};

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { handle, locale } = await params;
  const product = await fetchProduct(handle);
  if (!product) return { title: "Not found" };
  const env = publicEnv();
  const canonical = `${env.NEXT_PUBLIC_SITE_URL}/${locale}/products/${product.handle}`;
  return {
    title: product.seo?.title ?? product.title,
    description: product.seo?.description ?? product.description?.slice(0, 200),
    alternates: {
      canonical,
      languages: {
        de: `/de/products/${product.handle}`,
        en: `/en/products/${product.handle}`,
      },
    },
    openGraph: {
      type: "website",
      title: product.title,
      images: product.images.nodes.slice(0, 1).map((i) => ({
        url: i.url,
        width: i.width ?? undefined,
        height: i.height ?? undefined,
      })),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { handle, locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("product");
  const product = await fetchProduct(handle);
  if (!product) notFound();

  const env = publicEnv();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.images.nodes.map((i) => i.url),
    brand: product.vendor ?? "Hills of Hems",
    sku: product.variants.nodes[0]?.sku ?? undefined,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: product.priceRange.minVariantPrice.currencyCode,
      lowPrice: product.priceRange.minVariantPrice.amount,
      highPrice:
        product.priceRange.maxVariantPrice?.amount ??
        product.priceRange.minVariantPrice.amount,
      offerCount: product.variants.nodes.length,
      availability: product.availableForSale
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${env.NEXT_PUBLIC_SITE_URL}/${locale}/products/${product.handle}`,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <script
        type="application/ld+json"
        // JSON.stringify is safe for trusted server-controlled data.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={product.images.nodes} title={product.title} />

        <div className="space-y-8">
          <header className="space-y-2">
            {product.vendor && (
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {product.vendor}
              </p>
            )}
            <h1 className="text-3xl font-semibold tracking-tight">
              {product.title}
            </h1>
            <p className="text-lg tabular-nums">
              {formatPriceRange(product.priceRange, locale)}
            </p>
          </header>

          <BuyForm
            options={product.options}
            variants={product.variants.nodes}
          />

          {product.descriptionHtml && (
            <section>
              <h2 className="text-sm font-semibold mb-2">{t("description")}</h2>
              <div
                className="prose prose-sm max-w-none text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
