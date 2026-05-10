"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { submitQuoteAction } from "./actions";

export function QuoteForm() {
  const t = useTranslations("b2b");
  const tErrors = useTranslations("errors");
  const [state, action, pending] = useActionState(submitQuoteAction, null as
    | { ok: true }
    | { ok: false; error: string }
    | null);

  if (state?.ok) {
    return (
      <div
        role="status"
        className="rounded-md border bg-muted/50 p-6 text-sm"
      >
        {t("quoteSuccess")}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">{t("companyName")}</Label>
          <Input id="name" name="name" required maxLength={200} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="company">{t("companyName")}</Label>
          <Input id="company" name="company" maxLength={200} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" type="tel" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="message">Message</Label>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          maxLength={4000}
          className="w-full border rounded-md p-3 text-sm bg-background"
        />
      </div>
      {state?.ok === false && (
        <p role="alert" className="text-sm text-destructive">
          {state.error === "validation"
            ? tErrors("validation")
            : t("quoteError")}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>
        {pending ? t("quoteSubmit") + "…" : t("quoteSubmit")}
      </Button>
    </form>
  );
}
