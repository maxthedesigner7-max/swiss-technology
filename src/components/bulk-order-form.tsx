"use client";

import { useActionState } from "react";
import { CheckIcon } from "@/components/icons";
import { sendBulkRequest, type BulkFormState } from "@/lib/actions/storefront";
import { BULK_LIMITS } from "@/lib/bulk-orders";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { useCopy } from "@/i18n/provider";
import { BotTrap } from "@/components/bot-trap";

export function BulkOrderForm({ defaultProducts = "" }: { defaultProducts?: string }) {
  const copy = useCopy();
  const t = copy.bulk;
  const [state, action, pending] = useActionState<BulkFormState, FormData>(sendBulkRequest, null);
  const values = state && !state.ok ? state.values : undefined;
  const optional = <span className="font-normal text-faint"> {copy.forms.optional}</span>;

  return (
    <form action={action} className="card p-5 sm:p-7">
      <input type="hidden" name="locale" value={copy.locale} />
      <BotTrap />
      <h2 className="text-lg font-semibold text-ink">{t.formTitle}</h2>
      <p className="mt-1 text-sm text-muted">{t.formHint}</p>

      {state?.ok ? (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
          <CheckIcon className="mt-0.5 h-5 w-5 shrink-0" />
          {state.message}
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="bulk-products">{t.products}</label>
              <input
                id="bulk-products"
                name="products"
                className="field"
                placeholder={t.productsPlaceholder}
                defaultValue={values?.products ?? defaultProducts}
                maxLength={BULK_LIMITS.products}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="bulk-quantity">{t.quantity}</label>
              <input
                id="bulk-quantity"
                name="quantity"
                type="number"
                inputMode="numeric"
                min={2}
                max={BULK_LIMITS.maxQuantity}
                className="field"
                placeholder="10"
                defaultValue={values?.quantity}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="bulk-budget">{t.budget}{optional}</label>
              <input
                id="bulk-budget"
                name="budget"
                className="field"
                placeholder={t.budgetPlaceholder}
                defaultValue={values?.budget}
                maxLength={BULK_LIMITS.budget}
              />
            </div>
            <div>
              <label className="label" htmlFor="bulk-needed">{t.neededBy}{optional}</label>
              <input id="bulk-needed" name="neededBy" type="date" className="field" defaultValue={values?.neededBy} />
            </div>
            <div>
              <label className="label" htmlFor="bulk-deliver">{t.deliverTo}{optional}</label>
              <input
                id="bulk-deliver"
                name="deliverTo"
                className="field"
                placeholder={copy.checkout.emiratePlaceholder}
                defaultValue={values?.deliverTo}
                maxLength={FIELD_LIMITS.emirate}
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-6 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="bulk-name">{copy.forms.name}</label>
              <input
                id="bulk-name"
                name="name"
                autoComplete="name"
                className="field"
                placeholder={copy.forms.namePlaceholder}
                defaultValue={values?.name}
                maxLength={FIELD_LIMITS.name}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="bulk-company">{t.company}{optional}</label>
              <input
                id="bulk-company"
                name="company"
                autoComplete="organization"
                className="field"
                placeholder={t.companyPlaceholder}
                defaultValue={values?.company}
                maxLength={BULK_LIMITS.company}
              />
            </div>
            <div>
              <label className="label" htmlFor="bulk-phone">{copy.checkout.phone}</label>
              <input
                id="bulk-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="field"
                placeholder={copy.checkout.phonePlaceholder}
                defaultValue={values?.phone}
                maxLength={FIELD_LIMITS.phone}
                dir="ltr"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="bulk-email">{copy.forms.email}{optional}</label>
              <input
                id="bulk-email"
                name="email"
                type="email"
                autoComplete="email"
                className="field"
                placeholder={copy.checkout.emailPlaceholder}
                defaultValue={values?.email}
                maxLength={FIELD_LIMITS.email}
                dir="ltr"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="bulk-details">{t.details}{optional}</label>
              <textarea
                id="bulk-details"
                name="details"
                rows={4}
                className="field resize-y"
                placeholder={t.detailsPlaceholder}
                defaultValue={values?.details}
                maxLength={BULK_LIMITS.details}
              />
            </div>
          </div>

          {state && !state.ok && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.message}
            </p>
          )}

          <button type="submit" className="btn btn-primary mt-5 w-full" disabled={pending}>
            {pending ? t.sending : t.submit}
          </button>
        </>
      )}
    </form>
  );
}
