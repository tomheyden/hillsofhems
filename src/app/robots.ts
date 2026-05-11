import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/shopify/env";

export default function robots(): MetadataRoute.Robots {
  const env = publicEnv();
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/account/", "/b2b/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
