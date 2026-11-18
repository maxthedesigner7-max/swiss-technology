"use client";

import Link from "next/link";
import { BotTrap } from "@/components/bot-trap";
import { useActionState, useState } from "react";
import { ArrowRightIcon, EyeIcon, LockIcon, MailIcon } from "@/components/icons";
import { accountCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import {
  loginAction,
  registerAction,
  requestPasswordResetAction,
  resetPasswordAction,
  type AccountFormState,
} from "@/lib/actions/account";
import { FIELD_LIMITS } from "@/lib/form-limits";
import { whatsappLink } from "@/lib/site";

export function FormMessage({ state }: { state: AccountFormState }) {
  if (state?.error) {
    return (
      <p role="alert" className="anim-fade-up rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 ring-1 ring-red-100">
        {state.error}
      </p>
    );
  }
  if (state?.success) {
    return (
      <p role="status" className="anim-fade-up rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-100">
        {state.success}
      </p>
    );
  }
  return null;
}

/** A password input with a show/hide toggle. */
export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  hint,
  aside,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  aside?: React.ReactNode;
}) {
  const a = accountCopy(useCopy().locale);
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label className="label" htmlFor={id}>
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          className="field pe-11"
          autoComplete={autoComplete}
          minLength={autoComplete === "new-password" ? 8 : undefined}
          maxLength={128}
          dir="ltr"
          required
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          className={`absolute inset-y-0 end-0 grid w-11 place-items-center transition hover:text-ink ${visible ? "text-brand" : "text-faint"}`}
          aria-label={visible ? a.hidePassword : a.showPassword}
          aria-pressed={visible}
        >
          <EyeIcon className="h-[18px] w-[18px]" />
        </button>
      </div>
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(loginAction, null);
  const register = `${copy.base}/account/register${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={copy.locale} />
      <input type="hidden" name="next" value={next} />

      <div>
        <label className="label" htmlFor="login-identifier">
          {a.identifier}
        </label>
        <input
          id="login-identifier"
          name="identifier"
          className="field"
          autoComplete="username"
          inputMode="email"
          placeholder={a.identifierPlaceholder}
          defaultValue={state?.values?.identifier ?? ""}
          maxLength={FIELD_LIMITS.email}
          dir="ltr"
          autoFocus
          required
        />
      </div>

      <PasswordField
        id="login-password"
        name="password"
        label={a.password}
        autoComplete="current-password"
        aside={
          <Link href={`${copy.base}/account/forgot`} className="py-1.5 text-xs font-semibold text-brand hover:underline">
            {a.forgotPassword}
          </Link>
        }
      />

      <FormMessage state={state} />

      <button type="submit" className="btn-cta w-full" disabled={pending}>
        <LockIcon className="h-4 w-4" />
        {pending ? a.signingIn : a.signIn}
      </button>

      <div className="relative py-2 text-center text-xs text-faint">
        <span className="absolute inset-x-0 top-1/2 border-t border-line" aria-hidden="true" />
        <span className="relative bg-white px-3">{a.newHere}</span>
      </div>
      <Link href={register} className="btn btn-outline w-full">
        {a.createAccount}
        <ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />
      </Link>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(registerAction, null);
  const login = `${copy.base}/account/login${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  const [before, middle, after] = splitAgree(a.agree);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={copy.locale} />
      <input type="hidden" name="next" value={next} />
      <BotTrap />

      <div>
        <label className="label" htmlFor="register-name">
          {a.fullName}
        </label>
        <input
          id="register-name"
          name="name"
          className="field"
          autoComplete="name"
          defaultValue={state?.values?.name ?? ""}
          maxLength={FIELD_LIMITS.name}
          autoFocus
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="register-phone">
            {a.mobile}
          </label>
          <input
            id="register-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            className="field"
            autoComplete="tel"
            placeholder={a.mobilePlaceholder}
            defaultValue={state?.values?.phone ?? ""}
            maxLength={FIELD_LIMITS.phone}
            dir="ltr"
            required
          />
          <p className="mt-1 text-xs text-faint">{a.mobileHint}</p>
        </div>
        <div>
          <label className="label" htmlFor="register-email">
            {a.email}
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            className="field"
            autoComplete="email"
            placeholder={a.emailPlaceholder}
            defaultValue={state?.values?.email ?? ""}
            maxLength={FIELD_LIMITS.email}
            dir="ltr"
            required
          />
          <p className="mt-1 text-xs text-faint">{a.emailHint}</p>
        </div>
      </div>

      <PasswordField
        id="register-password"
        name="password"
        label={a.newPassword}
        autoComplete="new-password"
        hint={a.passwordHint}
      />

      <label className="flex items-start gap-3 rounded-lg border border-line p-3 text-sm text-ink-soft transition hover:border-faint">
        <input type="checkbox" name="marketingConsent" className="mt-0.5 h-4 w-4 shrink-0 accent-brand" />
        {a.marketing}
      </label>

      <FormMessage state={state} />

      <button type="submit" className="btn-cta w-full" disabled={pending}>
        {pending ? a.creating : a.createAccount}
        {!pending && <ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />}
      </button>

      <p className="text-center text-xs leading-relaxed text-muted">
        {before}
        <Link href={`${copy.base}/terms`} className="font-semibold text-ink hover:text-brand">
          {a.terms}
        </Link>
        {middle}
        <Link href={`${copy.base}/privacy`} className="font-semibold text-ink hover:text-brand">
          {a.privacy}
        </Link>
        {after}
      </p>

      <p className="border-t border-line pt-4 text-center text-sm text-muted">
        {a.haveAccount}{" "}
        <Link href={login} className="font-semibold text-brand hover:underline">
          {a.signIn}
        </Link>
      </p>
    </form>
  );
}

/** "…agree to our {terms} and {privacy}." → the text around the two links. */
function splitAgree(template: string): [string, string, string] {
  const [before, rest = ""] = template.split("{terms}");
  const [middle, after = ""] = rest.split("{privacy}");
  return [before, middle, after];
}

export function ForgotPasswordForm() {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(requestPasswordResetAction, null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={copy.locale} />
      <div>
        <label className="label" htmlFor="forgot-email">
          {a.email}
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          className="field"
          autoComplete="email"
          placeholder={a.emailPlaceholder}
          defaultValue={state?.values?.email ?? ""}
          maxLength={FIELD_LIMITS.email}
          dir="ltr"
          autoFocus
          required
        />
      </div>

      <FormMessage state={state} />

      <button type="submit" className="btn-cta w-full" disabled={pending}>
        <MailIcon className="h-4 w-4" />
        {pending ? a.sending : a.sendLink}
      </button>

      <a
        href={whatsappLink("Hi Swiss Technology, I need help signing in to my account.")}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-xs leading-relaxed text-muted transition hover:text-brand"
      >
        {a.forgotNoEmail}
      </a>

      <p className="border-t border-line pt-4 text-center text-sm">
        <Link href={`${copy.base}/account/login`} className="font-semibold text-brand hover:underline">
          {a.backToSignIn}
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(resetPasswordAction, null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={copy.locale} />
      <input type="hidden" name="token" value={token} />
      <PasswordField id="reset-new" name="newPassword" label={a.newPassword} autoComplete="new-password" hint={a.passwordHint} />
      <PasswordField id="reset-confirm" name="confirmPassword" label={a.confirmPassword} autoComplete="new-password" />
      <FormMessage state={state} />
      {state?.error && (
        <Link href={`${copy.base}/account/forgot`} className="block text-sm font-semibold text-brand hover:underline">
          {a.requestNewLink}
        </Link>
      )}
      <button type="submit" className="btn-cta w-full" disabled={pending}>
        <LockIcon className="h-4 w-4" />
        {pending ? a.saving : a.savePassword}
      </button>
    </form>
  );
}

