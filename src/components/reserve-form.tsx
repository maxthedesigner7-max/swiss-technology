"use client";

import { useActionState, useState } from "react";
import { BotTrap } from "@/components/bot-trap";
import { reserveProduct, type FormState } from "@/lib/actions/storefront";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { useCopy } from "@/i18n/provider";

/**
 * "Reserve for 24 hours". Closed, it is one button that fits a half-width cell;
 * opened, the form (or the thank-you) spans the whole row of a two-column parent.
 */
export function ReserveForm({ slug, productName }: { slug: string; productName: string }) {
  const copy = useCopy();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(reserveProduct, null);

  if (state?.ok) {
    return (
      <div className="col-span-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
        {state.message}
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline w-full px-3 text-center leading-tight">
        {copy.forms.reserveCta}
      </button>
    );
  }

  return (
    <form action={action} className="card col-span-2 p-5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="locale" value={copy.locale} />
      <BotTrap />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">{copy.forms.reserveTitle.replace("{name}", productName)}</h3>
          <p className="mt-0.5 text-xs text-muted">{copy.forms.reserveHint}</p>
        </div>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted hover:text-ink">
          {copy.forms.close}
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="res-name">
            {copy.forms.name}
          </label>
          <input id="res-name" maxLength={FIELD_LIMITS.name} name="customer" autoComplete="name" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="res-phone">
            {copy.forms.phone}
          </label>
          <input id="res-phone" maxLength={FIELD_LIMITS.phone} name="phone" type="tel" autoComplete="tel" inputMode="tel" className="field" placeholder="+971 …" dir="ltr" required />
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="res-email">
            {copy.forms.email} <span className="font-normal text-faint">{copy.forms.optional}</span>
          </label>
          <input id="res-email" maxLength={FIELD_LIMITS.email} name="email" type="email" className="field" dir="ltr" />
        </div>
        <div>
          <label className="label" htmlFor="res-emirate">
            {copy.forms.emirate}
          </label>
          <input id="res-emirate" maxLength={FIELD_LIMITS.emirate} name="emirate" className="field" placeholder="Sharjah" />
        </div>
      </div>

      <div className="mt-3">
        <label className="label" htmlFor="res-notes">
          {copy.forms.notes} <span className="font-normal text-faint">{copy.forms.optional}</span>
        </label>
        <textarea id="res-notes" maxLength={FIELD_LIMITS.notes} name="notes" rows={2} className="field resize-y" placeholder={copy.forms.notesPlaceholder} />
      </div>

      {state && !state.ok && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{state.message}</p>
      )}

      <button type="submit" className="btn btn-primary mt-4 w-full" disabled={pending}>
        {pending ? copy.forms.reserving : copy.forms.confirmReservation}
      </button>
    </form>
  );
}
