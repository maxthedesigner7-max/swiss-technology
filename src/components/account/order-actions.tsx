"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { CartIcon, CheckIcon, CloseIcon, CopyIcon, PlusIcon, RotateCcwIcon } from "@/components/icons";
import { FormMessage } from "@/components/account/auth-forms";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import {
  cancelOrderAction,
  claimOrderAction,
  requestReturnAction,
  type AccountFormState,
} from "@/lib/actions/account";
import { RETURN_REASONS } from "@/lib/site";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { useCart } from "@/lib/use-cart";

/** Puts an earlier order's devices that are still in stock back in the cart. */
export function BuyAgainButton({ lines }: { lines: { slug: string; qty: number }[] }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const { add } = useCart();
  const router = useRouter();
  const [done, setDone] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        for (const line of lines) add(line.slug, line.qty);
        setDone(true);
        router.push(`${copy.base}/cart`);
      }}
      className="btn btn-outline h-9 px-3 text-[13px]"
    >
      {done ? <CheckIcon className="h-4 w-4 text-deal" /> : <CartIcon className="h-4 w-4" />}
      {done ? a.addedToCart : a.buyAgain}
    </button>
  );
}

/** Adds an order placed as a guest, proven by its reference + mobile number. */
export function ClaimOrderForm({ defaultPhone }: { defaultPhone: string }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(claimOrderAction, null);

  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <input type="hidden" name="locale" value={copy.locale} />
      <div>
        <label className="label" htmlFor="claim-reference">
          {a.orderReference}
        </label>
        <input
          id="claim-reference"
          name="reference"
          className="field font-mono uppercase"
          placeholder="SWT-7K3QXP"
          defaultValue={state?.success ? "" : (state?.values?.reference ?? "")}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          dir="ltr"
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="claim-phone">
          {copy.locale === "ar" ? "رقم الجوال" : "Mobile number"}
        </label>
        <input
          id="claim-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          className="field"
          defaultValue={state?.values?.phone ?? defaultPhone}
          maxLength={40}
          dir="ltr"
          required
        />
      </div>
      <button type="submit" className="btn btn-primary h-11" disabled={pending}>
        <PlusIcon className="h-4 w-4" />
        {pending ? a.claiming : a.claimSubmit}
      </button>
      <div className="sm:col-span-3">
        <FormMessage state={state} />
      </div>
    </form>
  );
}

/** Copies a reference or serial number, with a short "Copied" confirmation. */
export function CopyButton({ value, label, className = "" }: { value: string; label?: string; className?: string }) {
  const a = accountCopy(useCopy().locale);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard
          ?.writeText(value)
          .then(() => {
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 1800);
          })
          .catch(() => undefined);
      }}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-muted transition hover:bg-surface hover:text-brand ${className}`}
      aria-label={label ? `${a.copy} ${label}` : a.copy}
    >
      {copied ? <CheckIcon className="h-3.5 w-3.5 text-deal" /> : <CopyIcon className="h-3.5 w-3.5" />}
      <span aria-live="polite">{copied ? a.copied : a.copy}</span>
    </button>
  );
}

/** Lets the shopper cancel an order the store hasn't confirmed yet. */
export function CancelOrderForm({ reference }: { reference: string }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(cancelOrderAction, null);

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(fillCopy(a.cancelConfirm, { reference }))) event.preventDefault();
      }}
      className="card border-amber-200 bg-amber-50/40 p-5"
    >
      <input type="hidden" name="locale" value={copy.locale} />
      <input type="hidden" name="reference" value={reference} />
      <h2 className="text-base font-bold text-ink">{a.cancelTitle}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">{a.cancelHint}</p>
      <div className="mt-4 space-y-3">
        <FormMessage state={state} />
        {!state?.success && (
          <button type="submit" className="btn btn-outline h-10 border-red-200 text-red-700 hover:border-red-400" disabled={pending}>
            <CloseIcon className="h-4 w-4" />
            {pending ? a.cancelling : a.cancelOrder}
          </button>
        )}
      </div>
    </form>
  );
}

export type ReturnableLine = { id: string; name: string; returnable: number };

/** Asks for a return of some or all of an order's devices (staff review it). */
export function ReturnRequestForm({
  reference,
  lines,
  deadline,
}: {
  reference: string;
  lines: ReturnableLine[];
  deadline: string;
}) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(requestReturnAction, null);

  return (
    <section className="card p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-brand ring-1 ring-line">
          <RotateCcwIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-ink">{a.returnTitle}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{fillCopy(a.returnHint, { date: deadline })}</p>
        </div>
      </div>

      {state?.success ? (
        <div className="mt-4">
          <FormMessage state={state} />
        </div>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn btn-outline mt-4 h-10">
          {a.returnStart}
        </button>
      ) : (
        // Submitted by hand rather than through `action`: React resets a form
        // after its action runs, and a <select> would lose the shopper's choice
        // whenever the request comes back with an error. The form needs
        // JavaScript to open anyway.
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            startTransition(() => action(formData));
          }}
          className="anim-fade-up mt-4 space-y-4"
        >
          <input type="hidden" name="locale" value={copy.locale} />
          <input type="hidden" name="reference" value={reference} />
          <fieldset>
            <legend className="label">{a.returnWhich}</legend>
            <ul className="divide-y divide-line rounded-lg border border-line">
              {lines.map((line) => (
                <li key={line.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <label htmlFor={`return-${line.id}`} className="min-w-0 text-sm text-ink [overflow-wrap:anywhere]">
                    {line.name}
                  </label>
                  <select
                    id={`return-${line.id}`}
                    name={`qty-${line.id}`}
                    defaultValue={lines.length === 1 ? String(Math.min(1, line.returnable)) : "0"}
                    className="field h-9 w-20 shrink-0 py-0"
                    aria-label={`${a.returnQty} — ${line.name}`}
                  >
                    {Array.from({ length: line.returnable + 1 }, (_, n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          </fieldset>
          <div>
            <label className="label" htmlFor="return-reason">
              {a.returnReason}
            </label>
            <select id="return-reason" name="reason" className="field" defaultValue="" required>
              <option value="" disabled>
                {a.returnReasonPick}
              </option>
              {RETURN_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {a.returnReasons[reason] ?? reason}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="return-notes">
              {a.returnNotes}
            </label>
            <textarea
              id="return-notes"
              name="notes"
              rows={3}
              maxLength={FIELD_LIMITS.notes}
              className="field min-h-[88px] py-2.5"
              placeholder={a.returnNotesPlaceholder}
              required
            />
          </div>
          <FormMessage state={state} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-primary h-10" disabled={pending}>
              {pending ? a.returnSending : a.returnSubmit}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-outline h-10">
              {a.cancel}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
