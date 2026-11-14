"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { CartIcon, CheckIcon, PlusIcon } from "@/components/icons";
import { FormMessage } from "@/components/account/auth-forms";
import { accountCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import { claimOrderAction, type AccountFormState } from "@/lib/actions/account";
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
          {copy.track.phone}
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
