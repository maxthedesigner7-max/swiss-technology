"use client";

import { useActionState } from "react";
import { CheckIcon, StoreIcon } from "@/components/icons";
import { saveSettings, type SettingsFormState } from "@/lib/actions/settings";
import { vatRatePercent, type StoreSettings } from "@/lib/store-config";

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(saveSettings, null);
  const saved = state && "ok" in state;

  return (
    <form action={action} className="space-y-5">
      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckIcon className="h-4 w-4" />
          Store settings saved. Checkout, delivery fees and invoices now use these values.
        </div>
      )}
      {state && "error" in state && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr] xl:items-start">
        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/8 text-brand">
                <StoreIcon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Store details</h2>
                <p className="mt-1 text-xs text-muted">
                  Printed on tax invoices and used for pickup information.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="settings-store-name">
                  Store name
                </label>
                <input
                  id="settings-store-name"
                  name="storeName"
                  className="field"
                  defaultValue={settings.storeName}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="settings-email">
                  Store email
                </label>
                <input
                  id="settings-email"
                  name="email"
                  type="email"
                  className="field"
                  defaultValue={settings.email}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="settings-phone">
                  Phone
                </label>
                <input id="settings-phone" name="phone" className="field" defaultValue={settings.phone} required />
              </div>
              <div>
                <label className="label" htmlFor="settings-whatsapp">
                  WhatsApp number
                </label>
                <input
                  id="settings-whatsapp"
                  name="whatsapp"
                  className="field"
                  defaultValue={settings.whatsapp}
                  placeholder="971567894691"
                  required
                />
                <p className="mt-1 text-[11px] text-faint">Digits only, including the country code.</p>
              </div>
              <div>
                <label className="label" htmlFor="settings-trn">
                  Tax registration number (TRN)
                </label>
                <input id="settings-trn" name="trn" className="field" defaultValue={settings.trn} />
                <p className="mt-1 text-[11px] text-faint">Leave blank until your TRN is issued.</p>
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="settings-street">
                  Street address
                </label>
                <input id="settings-street" name="street" className="field" defaultValue={settings.street} required />
              </div>
              <div>
                <label className="label" htmlFor="settings-city">
                  City / emirate
                </label>
                <input id="settings-city" name="city" className="field" defaultValue={settings.city} required />
              </div>
              <div>
                <label className="label" htmlFor="settings-country">
                  Country
                </label>
                <input id="settings-country" name="country" className="field" defaultValue={settings.country} required />
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Delivery & tax</h2>
            <p className="mt-1 text-xs text-muted">
              Catalogue prices remain tax-inclusive. The VAT rate is used to split invoices correctly.
            </p>
            <label className="mt-4 flex items-start gap-3 rounded-xl border border-line p-3 transition hover:border-faint">
              <input
                type="checkbox"
                name="deliveryEnabled"
                defaultChecked={settings.deliveryEnabled}
                className="mt-0.5 h-4 w-4 accent-[#f10e0e]"
              />
              <span>
                <span className="block text-sm font-semibold text-ink">Door delivery</span>
                <span className="mt-0.5 block text-xs text-muted">
                  On: customers can pick door delivery at checkout (pickup stays the default), enter their
                  address and pay cash on delivery. Off: in-store pickup only, and cash on delivery is hidden.
                  The fees below apply only while delivery is on.
                </span>
              </span>
            </label>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="settings-delivery-fee">
                  Delivery fee (AED)
                </label>
                <input
                  id="settings-delivery-fee"
                  name="deliveryFee"
                  type="number"
                  min="0"
                  step="1"
                  className="field"
                  defaultValue={settings.deliveryFee}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="settings-free-delivery">
                  Free delivery over (AED)
                </label>
                <input
                  id="settings-free-delivery"
                  name="freeDeliveryOver"
                  type="number"
                  min="0"
                  step="1"
                  className="field"
                  defaultValue={settings.freeDeliveryOver}
                  required
                />
                <p className="mt-1 text-[11px] text-faint">Set to 0 to always charge delivery.</p>
              </div>
              <div>
                <label className="label" htmlFor="settings-vat">
                  VAT rate (%)
                </label>
                <input
                  id="settings-vat"
                  name="vatRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="field"
                  defaultValue={vatRatePercent(settings.vatRate)}
                  required
                />
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Customer accounts</h2>
            <label className="mt-4 flex items-start gap-3 rounded-xl border border-line p-3 transition hover:border-faint">
              <input
                type="checkbox"
                name="requireAccount"
                defaultChecked={settings.requireAccount}
                className="mt-0.5 h-4 w-4 accent-[#f10e0e]"
              />
              <span>
                <span className="block text-sm font-semibold text-ink">Require an account to check out</span>
                <span className="mt-0.5 block text-xs text-muted">
                  On: shoppers sign in or create an account (name, mobile, email, password) before placing an order,
                  and every order appears in their account. Off: guest checkout is allowed too — signed-in shoppers
                  still get their details filled in and their orders saved.
                </span>
              </span>
            </label>
            <div className="mt-4">
              <label className="label" htmlFor="returnWindowDays">
                Online return requests (days after delivery)
              </label>
              <input
                id="returnWindowDays"
                name="returnWindowDays"
                type="number"
                inputMode="numeric"
                min={0}
                max={365}
                step={1}
                className="field max-w-[140px]"
                defaultValue={settings.returnWindowDays}
              />
              <p className="mt-1.5 text-xs text-muted">
                For this many days after an order is delivered or collected, customers can ask for a return from
                My account. Requests land under Orders → Returns awaiting inspection; nothing is refunded until you
                accept it. Customers can always cancel an order themselves until you confirm it. 0 turns online
                return requests off.
              </p>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Payment options</h2>
            <p className="mt-1 text-xs text-muted">Disabled methods disappear from checkout immediately.</p>
            <div className="mt-4 space-y-3">
              <label className="flex items-start gap-3 rounded-xl border border-line p-3 transition hover:border-faint">
                <input
                  type="checkbox"
                  name="codEnabled"
                  defaultChecked={settings.codEnabled}
                  className="mt-0.5 h-4 w-4 accent-[#f10e0e]"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">Cash on delivery</span>
                  <span className="mt-0.5 block text-xs text-muted">Collect cash when the courier arrives.</span>
                </span>
              </label>
              <label className="flex items-start gap-3 rounded-xl border border-line p-3 transition hover:border-faint">
                <input
                  type="checkbox"
                  name="payInStoreEnabled"
                  defaultChecked={settings.payInStoreEnabled}
                  className="mt-0.5 h-4 w-4 accent-[#f10e0e]"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">Pay in store</span>
                  <span className="mt-0.5 block text-xs text-muted">Card or cash when the customer collects.</span>
                </span>
              </label>
              <label className="flex items-start gap-3 rounded-xl border border-line p-3 transition hover:border-faint">
                <input
                  type="checkbox"
                  name="bankTransferEnabled"
                  defaultChecked={settings.bankTransferEnabled}
                  className="mt-0.5 h-4 w-4 accent-[#f10e0e]"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">Bank transfer</span>
                  <span className="mt-0.5 block text-xs text-muted">Share details with the customer after confirmation.</span>
                </span>
              </label>
            </div>
            <div className="mt-4">
              <label className="label" htmlFor="settings-bank-details">
                Bank transfer instructions
              </label>
              <textarea
                id="settings-bank-details"
                name="bankDetails"
                rows={4}
                className="field"
                defaultValue={settings.bankDetails ?? ""}
                placeholder="Bank name, account name, IBAN…"
              />
              <p className="mt-1 text-[11px] text-faint">Internal reference for staff; not shown on the storefront.</p>
            </div>
          </section>

          <section className="card border-brand/20 bg-brand/[0.035] p-5">
            <h2 className="text-sm font-semibold text-ink">Where these values are used</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>• Delivery fee and free-delivery threshold at checkout.</li>
              <li>• Enabled payment methods in the checkout form and server validation.</li>
              <li>• Store address, phone, TRN and VAT rate on tax invoices and order pickup details.</li>
            </ul>
          </section>

          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Saving settings…" : "Save settings"}
          </button>
        </div>
      </div>
    </form>
  );
}
