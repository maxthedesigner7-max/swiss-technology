"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { TagIcon } from "@/components/icons";
import { saveDiscount, type DiscountFormState } from "@/lib/actions/discounts";

export type DiscountFormValues = {
  id?: string;
  code: string;
  description: string | null;
  type: string;
  value: number;
  minSubtotal: number;
  maxUses: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
  usedCount?: number;
};

function dateInput(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

export function DiscountForm({ discount }: { discount?: DiscountFormValues }) {
  const values = discount ?? {
    code: "",
    description: null,
    type: "percentage",
    value: 1000,
    minSubtotal: 0,
    maxUses: null,
    startsAt: null,
    endsAt: null,
    active: true,
  };
  const [state, action, pending] = useActionState<DiscountFormState, FormData>(saveDiscount, null);
  const [type, setType] = useState(values.type);

  const valueDefault =
    values.type === "percentage"
      ? String(values.value / 100)
      : values.type === "fixed"
        ? String(values.value)
        : "";

  return (
    <form action={action} className="grid gap-5 xl:grid-cols-[1.4fr_1fr] xl:items-start">
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <div className="space-y-5">
        {state && "error" in state && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </div>
        )}

        <section className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/8 text-brand">
              <TagIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Discount details</h2>
              <p className="mt-1 text-xs text-muted">Codes are case-insensitive and validated again at checkout.</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="discount-code">
                Code
              </label>
              <input
                id="discount-code"
                name="code"
                className="field font-mono uppercase"
                defaultValue={values.code}
                placeholder="SWT10"
                maxLength={32}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="discount-type">
                Type
              </label>
              <select
                id="discount-type"
                name="type"
                className="field"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <option value="percentage">Percentage off</option>
                <option value="fixed">Fixed amount off</option>
                <option value="free-delivery">Free delivery</option>
              </select>
            </div>

            {type !== "free-delivery" && (
              <div>
                <label className="label" htmlFor="discount-value">
                  {type === "percentage" ? "Percentage (%)" : "Amount (AED)"}
                </label>
                <input
                  id="discount-value"
                  name="value"
                  type="number"
                  min="0"
                  step={type === "percentage" ? "0.01" : "1"}
                  max={type === "percentage" ? "100" : undefined}
                  className="field"
                  defaultValue={valueDefault}
                  required
                />
              </div>
            )}
            <div>
              <label className="label" htmlFor="discount-min">
                Minimum spend (AED)
              </label>
              <input
                id="discount-min"
                name="minSubtotal"
                type="number"
                min="0"
                step="1"
                className="field"
                defaultValue={values.minSubtotal}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="discount-description">
                Description <span className="font-normal text-faint">(optional)</span>
              </label>
              <input
                id="discount-description"
                name="description"
                className="field"
                defaultValue={values.description ?? ""}
                placeholder="Weekend iPhone promotion"
              />
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Schedule & limits</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="discount-starts">
                Starts
              </label>
              <input
                id="discount-starts"
                name="startsAt"
                type="date"
                className="field"
                defaultValue={dateInput(values.startsAt)}
              />
              <p className="mt-1 text-[11px] text-faint">Blank starts immediately.</p>
            </div>
            <div>
              <label className="label" htmlFor="discount-ends">
                Ends
              </label>
              <input
                id="discount-ends"
                name="endsAt"
                type="date"
                className="field"
                defaultValue={dateInput(values.endsAt)}
              />
              <p className="mt-1 text-[11px] text-faint">Blank never expires.</p>
            </div>
            <div>
              <label className="label" htmlFor="discount-max">
                Usage limit
              </label>
              <input
                id="discount-max"
                name="maxUses"
                type="number"
                min="1"
                step="1"
                className="field"
                defaultValue={values.maxUses ?? ""}
                placeholder="Unlimited"
              />
              <p className="mt-1 text-[11px] text-faint">Blank means unlimited redemptions.</p>
            </div>
          </div>

          <label className="mt-5 flex items-start gap-3 rounded-xl border border-line p-3">
            <input
              type="checkbox"
              name="active"
              defaultChecked={values.active}
              className="mt-0.5 h-4 w-4 accent-[#f10e0e]"
            />
            <span>
              <span className="block text-sm font-semibold text-ink">Active</span>
              <span className="mt-0.5 block text-xs text-muted">
                Inactive codes stay in the list but are rejected at checkout.
              </span>
            </span>
          </label>
        </section>
      </div>

      <div className="space-y-5">
        {values.usedCount !== undefined && (
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Usage</h2>
            <p className="mt-2 text-3xl font-bold text-ink">{values.usedCount}</p>
            <p className="mt-1 text-xs text-faint">
              redemption{values.usedCount === 1 ? "" : "s"} recorded against this code.
            </p>
          </section>
        )}

        <section className="card border-brand/20 bg-brand/[0.035] p-5">
          <h2 className="text-sm font-semibold text-ink">How codes apply</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
            <li>• Percentage and fixed codes discount the item subtotal.</li>
            <li>• Free-delivery codes discount the delivery fee only.</li>
            <li>• Usage limits and dates are checked inside the order transaction.</li>
            <li>• Cancelling an order releases the redemption.</li>
          </ul>
        </section>

        <div className="flex flex-col gap-2">
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Saving discount…" : values.id ? "Save discount" : "Create discount"}
          </button>
          <Link href="/admin/discounts" className="btn btn-outline w-full">
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}
