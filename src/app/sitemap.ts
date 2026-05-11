import type { MetadataRoute } from "next";

import { storefront } from "@/lib/shopify/client";
import { publicEnv } from "@/lib/shopify/env";
import { locales } from "@/lib/i18n/config";

type HandleRow = { handle: string; updatedAt?: string };

async function listHandles(
  field: "products" | "collections",
): Promise<HandleRow[]> {
  const sdk = storefront({ tags: [field] });
  try {
    if (field === "products") {
      const { products } = (await sdk.getAllProductHandles({
        first: 250,
      })) as {
        products: { nodes: HandleRow[] };
      };
      return products.nodes;
    }
    const { collections } = (await sdk.getCollections({ first: 250 })) as {
      collections: { nodes: HandleRow[] };
    };
    return collections.nodes;
  } catch {
    return [];
  }
}

function alternates(path: string, base: string) {
  return {
    languages: Object.fromEntries(
      locales.map((l) => [l, `${base}/${l}${path}`]),
    ),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const env = publicEnv();
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const now = new Date();

  const [products, collections] = await Promise.all([
    listHandles("products"),
    listHandles("collections"),
  ]);

  const staticPaths = ["", "/collections", "/cart", "/search"];

  const rows: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const path of staticPaths) {
      rows.push({
        url: `${base}/${locale}${path}`,
        lastModified: now,
        alternates: alternates(path, base),
      });
    }
    for (const c of collections) {
      rows.push({
        url: `${base}/${locale}/collections/${c.handle}`,
        lastModified: c.updatedAt ? new Date(c.updatedAt) : now,
        alternates: alternates(`/collections/${c.handle}`, base),
      });
    }
    for (const p of products) {
      rows.push({
        url: `${base}/${locale}/products/${p.handle}`,
        lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
        alternates: alternates(`/products/${p.handle}`, base),
      });
    }
  }

  return rows;
}
