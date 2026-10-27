"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveSupplier, type SupplierFormState } from "@/lib/actions/suppliers";

export type SupplierFormValues = {
  id?: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  paymentTerms: string;
  notes: string;
  active: boolean;
};

export const EMPTY_SUPPLIER: SupplierFormValues = {
  name: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  paymentTerms: "",
  notes: "",
  active: true,
};

export function SupplierForm({
  supplier,
  cancelHref,
}: {
  supplier?: SupplierFormValues;
  cancelHref: string;
}) {
  const values = supplier ?? EMPTY_SUPPLIER;
  const [state, action, pending] = useActionState<SupplierFormState, FormData>(saveSupplier, null);

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1.5fr_1fr] xl:items-start">
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <div className="space-y-6">
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Supplier details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="supplier-name">
                Trading name
              </label>
              <input
                id="supplier-name"
                name="name"
                className="field"
                defaultValue={values.name}
                placeholder="Gulf Devices Trading LLC"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="label" htmlFor="supplier-contact">
                Contact person
              </label>
              <input
                id="supplier-contact"
                name="contactName"
                className="field"
                defaultValue={values.contactName}
                placeholder="Rashid Al Mansoori"
              />
            </div>
            <div>
              <label className="label" htmlFor="supplier-phone">
                Phone
              </label>
              <input
                id="supplier-phone"
                name="phone"
                className="field"
                defaultValue={values.phone}
                placeholder="+971 4 555 0123"
              />
            </div>
            <div>
              <label className="label" htmlFor="supplier-email">
                Email
              </label>
              <input
                id="supplier-email"
                name="email"
                type="email"
                className="field"
                defaultValue={values.email}
                placeholder="orders@supplier.ae"
              />
            </div>
            <div>
              <label className="label" htmlFor="supplier-terms">
                Payment terms
              </label>
              <input
                id="supplier-terms"
                name="paymentTerms"
                className="field"
                defaultValue={values.paymentTerms}
                placeholder="Net 30 · 50% deposit"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="supplier-address">
                Address
              </label>
              <input
                id="supplier-address"
                name="address"
                className="field"
                defaultValue={values.address}
                placeholder="Street, area, emirate"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="supplier-notes">
                Notes
              </label>
              <textarea
                id="supplier-notes"
                name="notes"
                rows={4}
                className="field resize-y"
                defaultValue={values.notes}
                placeholder="Lead times, minimum order, returns policy, account manager…"
              />
            </div>
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Availability</h2>
          <label className="mt-4 flex items-start gap-3 rounded-xl border border-line p-3 text-sm text-ink-soft">
            <input
              type="checkbox"
              name="active"
              defaultChecked={values.active}
              className="mt-0.5 h-4 w-4 rounded border-line accent-[#f10e0e]"
            />
            <span>
              <span className="block font-medium text-ink">Active supplier</span>
              <span className="mt-0.5 block text-xs text-faint">
                Archived suppliers stay in history but are labelled in purchase orders.
              </span>
            </span>
          </label>
          <p className="mt-4 text-xs leading-relaxed text-faint">
            Purchase orders keep a snapshot of the supplier name if a record is deleted, so the purchasing history
            never breaks.
          </p>
        </section>

        {state?.error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Saving…" : values.id ? "Save supplier" : "Add supplier"}
          </button>
          <Link href={cancelHref} className="btn btn-outline w-full">
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}
