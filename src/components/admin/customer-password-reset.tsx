"use client";

import { useActionState } from "react";
import { setTemporaryCustomerPassword, type TemporaryPasswordState } from "@/lib/actions/customers";

/** Issues a one-off password for a customer locked out of their online account. */
export function CustomerPasswordReset({ customerId }: { customerId: string }) {
  const [state, action, pending] = useActionState<TemporaryPasswordState, FormData>(setTemporaryCustomerPassword, null);

  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="id" value={customerId} />
      {state && "password" in state ? (
        <div className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-900 ring-1 ring-amber-200">
          <p>Temporary password (shown once) — send it to the customer and ask them to change it under Profile:</p>
          <p className="mt-1.5 select-all font-mono text-base font-bold tracking-wider text-ink">{state.password}</p>
        </div>
      ) : (
        state && "error" in state && <p className="text-xs text-red-700">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:border-faint disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create a temporary password"}
      </button>
    </form>
  );
}
