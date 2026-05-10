import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { storefront } from "@/lib/shopify/client";
import { publicEnv } from "@/lib/shopify/env";

type ShopifyPage = {
  id: string;
  handle: string;
  title: string;
  body: string;
  bodySummary?: string | null;
  seo?: { title?: string | null; description?: string | null } | null;
  updatedAt: string;
};

async function fetchPage(handle: string): Promise<ShopifyPage | null> {
  const sdk = storefront({ tags: [`page:${handle}`] });
  try {
    const { page } = (await sdk.getPageByHandle({ handle })) as {
      page: ShopifyPage | null;
    };
    return page;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}): Promise<Metadata> {
  const { handle, locale } = await params;
  const page = await fetchPage(handle);
  if (!page) return { title: "Not found" };
  const env = publicEnv();
  return {
    title: page.seo?.title ?? page.title,
    description: page.seo?.description ?? page.bodySummary ?? undefined,
    alternates: {
      canonical: `${env.NEXT_PUBLIC_SITE_URL}/${locale}/pages/${page.handle}`,
      languages: {
        de: `/de/pages/${page.handle}`,
        en: `/en/pages/${page.handle}`,
      },
    },
  };
}

export default async function CmsPage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}) {
  const { handle, locale } = await params;
  setRequestLocale(locale);
  const page = await fetchPage(handle);
  if (!page) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{page.title}</h1>
      <div
        className="prose prose-sm max-w-none"
        dangerouslySetInnerHTML={{ __html: page.body }}
      />
    </article>
  );
}
