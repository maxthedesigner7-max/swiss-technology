"use client";

import { useActionState } from "react";
import { CheckIcon } from "@/components/icons";
import { updateStaff, type StaffFormState } from "@/lib/actions/staff";
import { PermissionMatrix } from "@/components/admin/permission-matrix";

export function StaffEditForm({
  member,
  isSelf,
}: {
  member: { id: string; name: string; email: string; role: string; active: boolean; grants: string[] };
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState<StaffFormState, FormData>(updateStaff, null);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={member.id} />

      {state && "ok" in state && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckIcon className="h-4 w-4" />
          {state.message ?? "Staff account updated."}
        </div>
      )}
      {state && "error" in state && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr] xl:items-start">
        <section className="card p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-faint">Account details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="staff-edit-name">
                Full name
              </label>
              <input id="staff-edit-name" name="name" className="field" defaultValue={member.name} required />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="staff-edit-email">
                Email
              </label>
              <input id="staff-edit-email" className="field bg-surface" value={member.email} disabled />
              <p className="mt-1 text-[11px] text-faint">
                Email addresses are permanent so audit history always points to the same account.
              </p>
            </div>
            <div>
              <label className="label" htmlFor="staff-edit-role">
                Role
              </label>
              {isSelf ? (
                <>
                  <input type="hidden" name="role" value={member.role} />
                  <input type="hidden" name="active" value="on" />
                  <input className="field bg-surface capitalize" value={member.role} disabled />
                </>
              ) : (
                <select id="staff-edit-role" name="role" className="field" defaultValue={member.role}>
                  <option value="staff">Staff — sales & stock operations</option>
                  <option value="manager">Manager — all operations & reports</option>
                  <option value="owner">Owner — full access including settings</option>
                </select>
              )}
            </div>
            <div>
              <label className="label" htmlFor="staff-edit-password">
                New password <span className="font-normal text-faint">(optional)</span>
              </label>
              <input
                id="staff-edit-password"
                name="password"
                type="password"
                className="field"
                minLength={8}
                autoComplete="new-password"
                placeholder="Leave blank to keep current"
              />
            </div>
            {!isSelf && (
              <label className="flex items-start gap-3 rounded-xl border border-line p-3 sm:col-span-2">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={member.active}
                  className="mt-0.5 h-4 w-4 accent-[#f10e0e]"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">Account is active</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Deactivated accounts keep their history but can no longer sign in.
                  </span>
                </span>
              </label>
            )}
          </div>
          {isSelf && (
            <p className="mt-4 rounded-lg bg-surface px-3 py-2 text-xs text-muted">
              This is your own account, so its owner role and active status are locked.
            </p>
          )}

          {!isSelf && (
            <div className="mt-4">
              <PermissionMatrix selected={member.grants} />
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Role permissions</h2>
          <dl className="mt-3 space-y-3 text-xs leading-relaxed text-muted">
            <div>
              <dt className="font-semibold text-ink">Owner</dt>
              <dd>Everything, including store settings, discounts and staff accounts.</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Manager</dt>
              <dd>Reports, purchasing, discounts and daily operations. No settings or staff management.</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Staff</dt>
              <dd>Products, inventory, orders, customers and messages.</dd>
            </div>
          </dl>
          <button type="submit" className="btn btn-primary mt-5 w-full" disabled={pending}>
            {pending ? "Saving account…" : "Save account"}
          </button>
        </section>
      </div>
    </form>
  );
}
