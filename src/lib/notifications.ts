import "server-only";

import { serverEnv } from "@/lib/shopify/env";

// ─────────────────────────────────────────────────────────────────────────────
// Notification surface.
//
// Single entry point for outbound notifications (sales team for quote
// requests, etc.). Swappable backends — current implementation hits Resend
// if RESEND_API_KEY is set, otherwise logs to stderr in dev.
// ─────────────────────────────────────────────────────────────────────────────

type Email = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export async function sendEmail(
  email: Email,
): Promise<{ ok: boolean; error?: string }> {
  const env = serverEnv();
  if (!env.RESEND_API_KEY) {
    // In dev, log so the developer can see what would have been sent.
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[notifications] No RESEND_API_KEY — would have sent:",
        email,
      );
      return { ok: true };
    }
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Hills of Hems <no-reply@hillsofhems.com>",
        to: [email.to],
        reply_to: email.replyTo,
        subject: email.subject,
        text: email.text,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: `${res.status} ${await res.text()}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "send failed" };
  }
}

export async function notifySales(payload: {
  fromEmail: string;
  companyName?: string;
  contactName: string;
  message: string;
  items?: { handle: string; quantity: number }[];
}) {
  const env = serverEnv();
  const to = env.SALES_EMAIL_TO ?? "sales@hillsofhems.com";
  const lines = [
    `Quote request from ${payload.contactName} <${payload.fromEmail}>`,
    payload.companyName ? `Company: ${payload.companyName}` : null,
    "",
    payload.message,
    "",
    payload.items?.length
      ? "Items:\n" +
        payload.items.map((i) => `  - ${i.handle} × ${i.quantity}`).join("\n")
      : null,
  ].filter(Boolean) as string[];

  return sendEmail({
    to,
    subject: `[Quote] ${payload.companyName ?? payload.contactName}`,
    text: lines.join("\n"),
    replyTo: payload.fromEmail,
  });
}
