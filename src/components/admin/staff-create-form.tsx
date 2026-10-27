"use client";

import { useActionState, useEffect, useRef } from "react";
import { CheckIcon, PlusIcon } from "@/components/icons";
import { createStaff, type StaffFormState } from "@/lib/actions/staff";
import { PermissionMatrix } from "@/components/admin/permission-matrix";

export function StaffCreateForm() {
  const [state, action, pending] = useActionState<StaffFormState, FormData>(createStaff, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state && "ok" in state) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card p-5">
      <h2 className="text-sm font-semibold text-ink">Add a staff account</h2>
      <p className="mt-1 text-xs text-muted">They can sign in immediately with this email and password.</p>

      {state && "ok" in state && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.message ?? "Staff account created."}
        </div>
      )}
      {state && "error" in state && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {state.error}
        </div>
      )}

      <div className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor="staff-name">
            Full name
          </label>
          <input id="staff-name" name="name" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="staff-email">
            Email
          </label>
          <input id="staff-email" name="email" type="email" className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="staff-password">
            Temporary password
          </label>
          <input
            id="staff-password"
            name="password"
            type="password"
            className="field"
            minLength={8}
            autoComplete="new-password"
            required
          />
          <p className="mt-1 text-[11px] text-faint">At least 8 characters. Share it securely.</p>
        </div>
        <div>
          <label className="label" htmlFor="staff-role">
            Role
          </label>
          <select id="staff-role" name="role" className="field" defaultValue="staff">
            <option value="staff">Staff — sales & stock operations</option>
            <option value="manager">Manager — all operations & reports</option>
            <option value="owner">Owner — full access including settings</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <PermissionMatrix />
      </div>

      <button type="submit" className="btn btn-primary mt-4 w-full" disabled={pending}>
        <PlusIcon className="h-4 w-4" />
        {pending ? "Creating account…" : "Create staff account"}
      </button>
    </form>
  );
}
