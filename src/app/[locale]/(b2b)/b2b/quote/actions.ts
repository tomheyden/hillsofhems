"use server";

import { z } from "zod";

import { admin } from "@/lib/shopify/admin";
import { serverEnv } from "@/lib/shopify/env";
import { notifySales } from "@/lib/notifications";

const schema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  company: z.string().max(200).optional(),
  phone: z.string().max(40).optional(),
  message: z.string().min(1).max(4000),
});

const DRAFT_ORDER_MUTATION = /* GraphQL */ `
  mutation DraftOrderCreate($input: DraftOrderInput!) {
    draftOrderCreate(input: $input) {
      draftOrder {
        id
        name
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export async function submitQuoteAction(_prev: unknown, formData: FormData) {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company") || undefined,
    phone: formData.get("phone") || undefined,
    message: formData.get("message"),
  });
  if (!parsed.success) {
    return { ok: false as const, error: "validation" };
  }

  // Try to create a tagged draft order so sales has a Shopify-native record.
  // If Admin API isn't configured (e.g. local dev), fall back to email-only.
  let draftCreated = false;
  try {
    if (serverEnv().SHOPIFY_ADMIN_API_TOKEN) {
      await admin(DRAFT_ORDER_MUTATION, {
        input: {
          tags: ["quote-request"],
          note: parsed.data.message,
          email: parsed.data.email,
          customAttributes: [
            { key: "name", value: parsed.data.name },
            ...(parsed.data.company
              ? [{ key: "company", value: parsed.data.company }]
              : []),
            ...(parsed.data.phone
              ? [{ key: "phone", value: parsed.data.phone }]
              : []),
          ],
        },
      });
      draftCreated = true;
    }
  } catch {
    // Email is still attempted below — sales must always be notified.
  }

  const notify = await notifySales({
    fromEmail: parsed.data.email,
    companyName: parsed.data.company,
    contactName: parsed.data.name,
    message: parsed.data.message,
  });

  if (!notify.ok && !draftCreated) {
    return { ok: false as const, error: "delivery" };
  }
  return { ok: true as const };
}
