"use client";

import { useActionState } from "react";
import { BotTrap } from "@/components/bot-trap";
import { sendInquiry, type FormState } from "@/lib/actions/storefront";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { useCopy } from "@/i18n/provider";

export function InquiryForm({
  productId,
  productName,
  variant = "ask",
}: {
  productId?: string;
  productName?: string;
  /** "notify" is for a sold-out device: the same form, asking to be told when a similar one arrives. */
  variant?: "ask" | "notify";
}) {
  const copy = useCopy();
  const [state, action, pending] = useActionState<FormState, FormData>(sendInquiry, null);
  const notify = variant === "notify";

  return (
    <form id="inquiry" action={action} className="card scroll-mt-28 p-5 sm:p-6">
      {productId && <input type="hidden" name="productId" value={productId} />}
      <input type="hidden" name="locale" value={copy.locale} />
      <BotTrap />
      {notify && productName && <input type="hidden" name="subject" value={copy.forms.notifySubject.replace("{name}", productName)} />}

      <h2 className="text-base font-semibold text-ink">{notify ? copy.forms.notifyTitle : copy.forms.inquiryTitle}</h2>
      <p className="mt-1 text-sm text-muted">{notify ? copy.forms.notifyHint : copy.forms.inquiryHint}</p>

      {state?.ok ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {state.message}
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="inq-name">
                {copy.forms.name}
              </label>
              <input id="inq-name" maxLength={FIELD_LIMITS.name} name="name" autoComplete="name" className="field" placeholder={copy.forms.namePlaceholder} required />
            </div>
            <div>
              <label className="label" htmlFor="inq-phone">
                {copy.forms.phone}
              </label>
              <input
                id="inq-phone"
                maxLength={FIELD_LIMITS.phone}
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                className="field"
                placeholder="+971 …"
                dir="ltr"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="label" htmlFor="inq-email">
              {copy.forms.email}
            </label>
            <input
              id="inq-email"
              maxLength={FIELD_LIMITS.email}
              name="email"
              type="email"
              autoComplete="email"
              className="field"
              placeholder="you@example.com"
              dir="ltr"
            />
            <p className="mt-1 text-xs text-faint">{copy.forms.contactEither}</p>
          </div>

          <div className="mt-3">
            <label className="label" htmlFor="inq-body">
              {copy.forms.message}
            </label>
            <textarea
              id="inq-body"
              maxLength={FIELD_LIMITS.message}
              name="body"
              rows={4}
              className="field resize-y"
              defaultValue={
                productName
                  ? (notify ? copy.forms.notifyAbout : copy.forms.inquiryAbout).replace("{name}", productName)
                  : ""
              }
              placeholder={copy.forms.messagePlaceholder}
              required
            />
          </div>

          {state && !state.ok && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{state.message}</p>
          )}

          <button type="submit" className="btn btn-primary mt-4 w-full" disabled={pending}>
            {pending ? copy.forms.sending : notify ? copy.forms.notifySend : copy.forms.sendInquiry}
          </button>
        </>
      )}
    </form>
  );
}
