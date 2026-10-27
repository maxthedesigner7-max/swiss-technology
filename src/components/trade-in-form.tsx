"use client";

import { useActionState } from "react";
import { submitTradeIn, type FormState } from "@/lib/actions/storefront";
import { CONDITIONS } from "@/lib/site";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { useCopy } from "@/i18n/provider";

export function TradeInForm() {
  const copy = useCopy();
  const [state, action, pending] = useActionState<FormState, FormData>(submitTradeIn, null);

  if (state?.ok) {
    return (
      <div className="card p-6">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {state.message}
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="card p-6">
      <h2 className="text-lg font-semibold text-ink">{copy.forms.quoteTitle}</h2>
      <p className="mt-1 text-sm text-muted">
        {copy.forms.quoteHint}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="sell-name">
            {copy.forms.name}
          </label>
          <input id="sell-name" maxLength={FIELD_LIMITS.name} name="name" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="sell-phone">
            {copy.forms.phone}
          </label>
          <input id="sell-phone" maxLength={FIELD_LIMITS.phone} name="phone" className="field" placeholder="+971 …" />
        </div>
      </div>

      <div className="mt-3">
        <label className="label" htmlFor="sell-email">
          {copy.forms.email}
        </label>
        <input id="sell-email" maxLength={FIELD_LIMITS.email} name="email" type="email" className="field" required />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <label className="label" htmlFor="sell-device">
            {copy.forms.device}
          </label>
          <input
            id="sell-device"
            maxLength={FIELD_LIMITS.device}
            name="device"
            className="field"
            placeholder="e.g. iPhone 13 Pro 256GB"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="sell-condition">
            {copy.forms.condition}
          </label>
          <select id="sell-condition" name="condition" className="field" defaultValue="Excellent">
            {CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {(copy.conditions as Record<string, string>)[condition] ?? condition}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3">
        <label className="label" htmlFor="sell-notes">
          {copy.forms.anythingElse} <span className="font-normal text-faint">{copy.forms.optional}</span>
        </label>
        <textarea
          id="sell-notes"
          maxLength={FIELD_LIMITS.notes}
          name="notes"
          rows={4}
          className="field resize-y"
          placeholder={copy.forms.deviceNotesPlaceholder}
        />
      </div>

      {state && !state.ok && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.message}</p>
      )}

      <button type="submit" className="btn btn-primary mt-5 w-full" disabled={pending}>
        {pending ? copy.forms.sending : copy.forms.requestQuote}
      </button>
      <p className="mt-3 text-center text-xs text-faint">
        {copy.forms.preferChat}
      </p>
    </form>
  );
}
