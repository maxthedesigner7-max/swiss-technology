"use client";

import { useActionState } from "react";
import { CheckIcon, LockIcon, LogOutIcon } from "@/components/icons";
import { FormMessage, PasswordField } from "@/components/account/auth-forms";
import { accountCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import {
  changePasswordAction,
  logoutAction,
  updateProfileAction,
  type AccountFormState,
} from "@/lib/actions/account";
import { FIELD_LIMITS } from "@/lib/form-limits";

export type ProfileDefaults = {
  name: string;
  phone: string;
  email: string;
  emirate: string;
  address: string;
  marketingConsent: boolean;
};

export function ProfileForm({ defaults }: { defaults: ProfileDefaults }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(updateProfileAction, null);
  const value = (key: keyof Omit<ProfileDefaults, "marketingConsent">) => state?.values?.[key] ?? defaults[key];

  return (
    <form action={action} className="card p-5 sm:p-6">
      <input type="hidden" name="locale" value={copy.locale} />
      <h2 className="text-base font-bold text-ink">{a.detailsTitle}</h2>
      <p className="mt-1 text-sm text-muted">{a.detailsHint}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="profile-name">
            {a.fullName}
          </label>
          <input id="profile-name" name="name" className="field" autoComplete="name" defaultValue={value("name")} maxLength={FIELD_LIMITS.name} required />
        </div>
        <div>
          <label className="label" htmlFor="profile-phone">
            {a.mobile}
          </label>
          <input
            id="profile-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            className="field"
            autoComplete="tel"
            defaultValue={value("phone")}
            maxLength={FIELD_LIMITS.phone}
            dir="ltr"
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="profile-email">
            {a.email}
          </label>
          <input
            id="profile-email"
            name="email"
            type="email"
            className="field"
            autoComplete="email"
            defaultValue={value("email")}
            maxLength={FIELD_LIMITS.email}
            dir="ltr"
            required
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="profile-address">
            {a.address} <span className="font-normal text-faint">{a.optional}</span>
          </label>
          <input
            id="profile-address"
            name="address"
            className="field"
            autoComplete="street-address"
            placeholder={a.addressPlaceholder}
            defaultValue={value("address")}
            maxLength={FIELD_LIMITS.address}
          />
        </div>
        <div>
          <label className="label" htmlFor="profile-emirate">
            {a.emirate} <span className="font-normal text-faint">{a.optional}</span>
          </label>
          <input
            id="profile-emirate"
            name="emirate"
            className="field"
            autoComplete="address-level1"
            placeholder={a.emiratePlaceholder}
            defaultValue={value("emirate")}
            maxLength={FIELD_LIMITS.emirate}
          />
        </div>
        <label className="flex items-start gap-3 self-end rounded-lg border border-line p-3 text-sm text-ink-soft transition hover:border-faint">
          <input
            type="checkbox"
            name="marketingConsent"
            defaultChecked={defaults.marketingConsent}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#f10e0e]"
          />
          {a.marketing}
        </label>
      </div>

      <div className="mt-5 space-y-3">
        <FormMessage state={state} />
        <button type="submit" className="btn btn-primary" disabled={pending}>
          <CheckIcon className="h-4 w-4" />
          {pending ? a.saving : a.saveDetails}
        </button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(changePasswordAction, null);

  return (
    <form action={action} className="card p-5 sm:p-6">
      <input type="hidden" name="locale" value={copy.locale} />
      <h2 className="text-base font-bold text-ink">{a.passwordTitle}</h2>
      <p className="mt-1 text-sm text-muted">{a.passwordHintChange}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 sm:max-w-sm">
          <PasswordField id="password-current" name="currentPassword" label={a.currentPassword} autoComplete="current-password" />
        </div>
        <PasswordField id="password-new" name="newPassword" label={a.newPassword} autoComplete="new-password" hint={a.passwordHint} />
        <PasswordField id="password-confirm" name="confirmPassword" label={a.confirmPassword} autoComplete="new-password" />
      </div>
      <div className="mt-5 space-y-3">
        <FormMessage state={state} />
        <button type="submit" className="btn btn-outline" disabled={pending}>
          <LockIcon className="h-4 w-4" />
          {pending ? a.saving : a.changePassword}
        </button>
      </div>
    </form>
  );
}

export function SignOutCard() {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  return (
    <form action={logoutAction} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <input type="hidden" name="locale" value={copy.locale} />
      <div>
        <h2 className="text-base font-bold text-ink">{a.signOutTitle}</h2>
        <p className="mt-1 text-sm text-muted">{a.signOutHint}</p>
      </div>
      <button type="submit" className="btn btn-outline shrink-0">
        <LogOutIcon className="h-4 w-4 rtl:-scale-x-100" />
        {a.signOut}
      </button>
    </form>
  );
}
