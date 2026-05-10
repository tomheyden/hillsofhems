import { resolveBuyerCompany } from "@/lib/b2b/context";

/**
 * Renders its children only for visitors authenticated as a B2B company
 * contact. When the feature flag is off or the visitor isn't B2B, renders
 * `fallback` (default: null).
 *
 * This is a Server Component on purpose — the B2B check must happen on the
 * server so we don't leak hints about pricing tiers to the public bundle.
 */
export async function B2BOnly({
  children,
  fallback = null,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const buyer = await resolveBuyerCompany();
  if (!buyer) return <>{fallback}</>;
  return <>{children}</>;
}

export async function getB2BBuyer() {
  return resolveBuyerCompany();
}
