import "server-only";

import { cookies, headers } from "next/headers";

import { publicEnv } from "@/lib/shopify/env";
import { getValidSession } from "@/lib/auth/session";
import { customerGraphQL } from "@/lib/shopify/customer-account";

// ─────────────────────────────────────────────────────────────────────────────
// Buyer-company resolver.
//
// Reads the logged-in customer's company association via the Customer Account
// API and persists the chosen companyLocationId in a cookie so subsequent
// requests can build the B2B cart context without re-querying.
//
// When NEXT_PUBLIC_B2B_ENABLED is false the resolver returns null without
// hitting the API — this lets the rest of the app render B2B-aware UI without
// branching everywhere.
// ─────────────────────────────────────────────────────────────────────────────

const COMPANY_COOKIE = "hoh_company_id";
const LOCATION_COOKIE = "hoh_company_location_id";

export type BuyerCompany = {
  company: { id: string; name: string };
  locations: { id: string; name: string }[];
  activeLocationId: string;
  paymentTerms?: string | null;
};

export async function resolveBuyerCompany(): Promise<BuyerCompany | null> {
  if (!publicEnv().NEXT_PUBLIC_B2B_ENABLED) return null;

  const session = await getValidSession();
  if (!session) return null;

  const hdrs = await headers();
  const cookieStore = await cookies();

  // Fast path: middleware already attached x-buyer-company-id from a prior
  // resolution, and we have a location cookie.
  const fastCompanyId = hdrs.get("x-buyer-company-id");
  const cookieLocationId = cookieStore.get(LOCATION_COOKIE)?.value;

  try {
    const client = customerGraphQL(session);
    const data = (await client.request(`
      query BuyerCompany {
        customer {
          companyContacts(first: 1) {
            edges {
              node {
                company { id name }
                locations(first: 20) { edges { node { id name } } }
              }
            }
          }
        }
      }
    `)) as {
      customer: {
        companyContacts: {
          edges: {
            node: {
              company: { id: string; name: string };
              locations: {
                edges: { node: { id: string; name: string } }[];
              };
            };
          }[];
        };
      };
    };

    const contact = data.customer.companyContacts.edges[0]?.node;
    if (!contact) return null;

    const locations = contact.locations.edges.map((e) => e.node);
    const activeLocationId =
      (fastCompanyId === contact.company.id && cookieLocationId) ||
      locations[0]?.id;

    if (!activeLocationId) return null;

    return {
      company: contact.company,
      locations,
      activeLocationId,
    };
  } catch {
    return null;
  }
}

/**
 * Convenience: returns true when the current viewer is acting on behalf of a
 * B2B company. Cheap because it short-circuits on the feature flag.
 */
export async function isB2BBuyer(): Promise<boolean> {
  return (await resolveBuyerCompany()) !== null;
}

export { COMPANY_COOKIE, LOCATION_COOKIE };
