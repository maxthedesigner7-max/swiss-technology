"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/account/auth-forms";
import { CheckIcon, MapPinIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import {
  deleteAddressAction,
  saveAddressAction,
  setDefaultAddressAction,
  type AccountFormState,
} from "@/lib/actions/account";
import { FIELD_LIMITS } from "@/lib/form-limits";

export type BookAddress = { id: string; label: string; address: string; emirate: string; isDefault: boolean };

/** Add / edit form. `entry` set = editing that address. */
function AddressForm({
  entry,
  first,
  onDone,
  onCancel,
}: {
  entry: BookAddress | null;
  first: boolean;
  onDone: () => void;
  onCancel: () => void;
}) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(async (prev, formData) => {
    const result = await saveAddressAction(prev, formData);
    if (result?.success) onDone();
    return result;
  }, null);
  const value = (key: "label" | "address" | "emirate") => state?.values?.[key] ?? entry?.[key] ?? "";
  const idPrefix = entry ? `address-${entry.id}` : "address-new";

  return (
    <form action={action} className="anim-fade-up grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="locale" value={copy.locale} />
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <div>
        <label className="label" htmlFor={`${idPrefix}-label`}>
          {a.addressLabel} <span className="font-normal text-faint">{a.optional}</span>
        </label>
        <input
          id={`${idPrefix}-label`}
          name="label"
          className="field"
          placeholder={a.addressLabelPlaceholder}
          defaultValue={value("label")}
          maxLength={40}
        />
      </div>
      <div>
        <label className="label" htmlFor={`${idPrefix}-emirate`}>
          {a.emirate}
        </label>
        <input
          id={`${idPrefix}-emirate`}
          name="emirate"
          className="field"
          autoComplete="address-level1"
          placeholder={a.emiratePlaceholder}
          defaultValue={value("emirate")}
          maxLength={FIELD_LIMITS.emirate}
          list="account-emirates"
          required
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={`${idPrefix}-address`}>
          {a.address}
        </label>
        <input
          id={`${idPrefix}-address`}
          name="address"
          className="field"
          autoComplete="street-address"
          placeholder={a.addressPlaceholder}
          defaultValue={value("address")}
          maxLength={FIELD_LIMITS.address}
          required
        />
      </div>
      {!first && !entry?.isDefault && (
        <label className="flex items-center gap-2.5 text-sm text-ink-soft sm:col-span-2">
          <input
            type="checkbox"
            name="isDefault"
            defaultChecked={state?.values?.isDefault === "on"}
            className="h-4 w-4 accent-[#f10e0e]"
          />
          {a.useAsDefault}
        </label>
      )}
      <div className="space-y-3 sm:col-span-2">
        <FormMessage state={state?.success ? null : state} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary h-10" disabled={pending}>
            <CheckIcon className="h-4 w-4" />
            {pending ? a.saving : a.saveAddress}
          </button>
          <button type="button" onClick={onCancel} className="btn btn-outline h-10">
            {a.cancel}
          </button>
        </div>
      </div>
    </form>
  );
}

/** Saved addresses with add / edit / delete / make default. */
export function AddressBook({ addresses, max }: { addresses: BookAddress[]; max: number }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  // "new", an address id being edited, or null.
  const [editing, setEditing] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const done = () => {
    setEditing(null);
    setSaved(true);
  };

  return (
    <div className="space-y-4">
      <datalist id="account-emirates">
        {a.emirates.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {saved && editing === null && <FormMessage state={{ success: a.msg.addressSaved }} />}

      {addresses.length === 0 && editing !== "new" && (
        <div className="grid place-items-center rounded-lg border border-dashed border-rule bg-surface/60 px-6 py-12 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
            <MapPinIcon className="h-5 w-5" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-ink">{a.noAddressesTitle}</h3>
          <p className="mt-1 max-w-sm text-sm text-muted">{a.noAddressesHint}</p>
        </div>
      )}

      {addresses.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {addresses.map((entry) => (
            <li key={entry.id} className={`card p-4 sm:p-5 ${entry.isDefault ? "border-brand/30 ring-1 ring-brand/10" : ""}`}>
              {editing === entry.id ? (
                <AddressForm entry={entry} first={false} onDone={done} onCancel={() => setEditing(null)} />
              ) : (
                <div className="flex h-full flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                      <MapPinIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                        {entry.label || a.addressDefaultLabel}
                        {entry.isDefault && (
                          <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white">{a.defaultBadge}</span>
                        )}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">{entry.address}</p>
                      {entry.emirate && <p className="text-sm text-muted">{entry.emirate}</p>}
                    </div>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSaved(false);
                        setEditing(entry.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-ink transition hover:bg-surface hover:text-brand"
                    >
                      <PencilIcon className="h-3.5 w-3.5" />
                      {a.editAddress}
                    </button>
                    {!entry.isDefault && (
                      <form action={setDefaultAddressAction}>
                        <input type="hidden" name="locale" value={copy.locale} />
                        <input type="hidden" name="id" value={entry.id} />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-ink transition hover:bg-surface hover:text-brand"
                        >
                          <CheckIcon className="h-3.5 w-3.5" />
                          {a.makeDefault}
                        </button>
                      </form>
                    )}
                    <form
                      action={deleteAddressAction}
                      onSubmit={(event) => {
                        if (!window.confirm(a.deleteAddressConfirm)) event.preventDefault();
                      }}
                      className="ms-auto"
                    >
                      <input type="hidden" name="locale" value={copy.locale} />
                      <input type="hidden" name="id" value={entry.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-muted transition hover:bg-red-50 hover:text-red-700"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        {a.deleteAddress}
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing === "new" ? (
        <section className="card p-5 sm:p-6">
          <h3 className="mb-4 text-base font-bold text-ink">{a.newAddress}</h3>
          <AddressForm entry={null} first={addresses.length === 0} onDone={done} onCancel={() => setEditing(null)} />
        </section>
      ) : addresses.length < max ? (
        <button
          type="button"
          onClick={() => {
            setSaved(false);
            setEditing("new");
          }}
          className="btn btn-outline"
        >
          <PlusIcon className="h-4 w-4" />
          {a.addAddress}
        </button>
      ) : null}
      <p className="text-xs text-faint">{fillCopy(a.addressLimitNote, { n: max })}</p>
    </div>
  );
}
