import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import crypto from "node:crypto";

import { serverEnv } from "@/lib/shopify/env";

// ─────────────────────────────────────────────────────────────────────────────
// Shopify webhook → revalidateTag bridge.
//
// Subscribe Shopify webhooks (Admin → Notifications → Webhooks) for:
//   - products/update     → revalidates product:{handle} + collection:*
//   - collections/update  → revalidates collection:{handle}
//   - inventory_levels/update → revalidates product:* (best-effort)
//
// All webhooks should POST to /api/revalidate with the body verified via the
// X-Shopify-Hmac-Sha256 header. The shared secret lives in env as
// SHOPIFY_WEBHOOK_SECRET — fetch it via Shopify Admin "Reveal secret".
// ─────────────────────────────────────────────────────────────────────────────

export const runtime = "nodejs";

function verifyHmac(body: string, header: string | null, secret: string) {
  if (!header) return false;
  const digest = crypto
    .createHmac("sha256", secret)
    .update(body, "utf8")
    .digest("base64");
  // timingSafeEqual requires equal lengths — fail fast otherwise.
  if (digest.length !== header.length) return false;
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(header));
}

export async function POST(req: Request) {
  const env = serverEnv();
  if (!env.SHOPIFY_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "SHOPIFY_WEBHOOK_SECRET not configured" },
      { status: 500 },
    );
  }

  const body = await req.text();
  const hmac = req.headers.get("x-shopify-hmac-sha256");
  if (!verifyHmac(body, hmac, env.SHOPIFY_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "invalid hmac" }, { status: 401 });
  }

  const topic = req.headers.get("x-shopify-topic") ?? "";
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const revalidated: string[] = [];

  function bump(tag: string) {
    // In Next 16 revalidateTag warns without the second arg; "max" tells the
    // runtime to expire immediately on the next read.
    revalidateTag(tag, "max");
    revalidated.push(tag);
  }

  switch (topic) {
    case "products/update":
    case "products/create": {
      const handle = (payload.handle as string | undefined) ?? "";
      if (handle) bump(`product:${handle}`);
      bump("products");
      break;
    }
    case "collections/update":
    case "collections/create": {
      const handle = (payload.handle as string | undefined) ?? "";
      if (handle) bump(`collection:${handle}`);
      bump("collections");
      break;
    }
    case "inventory_levels/update": {
      // We don't know which product without an extra Admin call. Bust the
      // generic tag and let pages refresh on next request.
      bump("products");
      break;
    }
    default:
      // Unknown topic — accept but no-op.
      break;
  }

  return NextResponse.json({ ok: true, topic, revalidated });
}
