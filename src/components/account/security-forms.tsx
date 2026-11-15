"use client";

import { useActionState } from "react";
import { FormMessage, PasswordField } from "@/components/account/auth-forms";
import { LaptopIcon, LogOutIcon, SmartphoneIcon, TabletIcon, TrashIcon } from "@/components/icons";
import { accountCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import { closeAccountAction, endSessionAction, type AccountFormState } from "@/lib/actions/account";
import type { DeviceKind } from "@/lib/user-agent";

export type SessionRow = {
  handle: string;
  title: string;
  kind: DeviceKind;
  lastActive: string;
  signedIn: string;
  current: boolean;
};

const KIND_ICONS = { phone: SmartphoneIcon, tablet: TabletIcon, computer: LaptopIcon };

/** Browsers signed in to the account, with sign-out for each other one. */
export function SessionsList({ sessions }: { sessions: SessionRow[] }) {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(endSessionAction, null);
  const others = sessions.filter((session) => !session.current).length;

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-base font-bold text-ink">{a.sessionsTitle}</h2>
      <p className="mt-1 text-sm text-muted">{a.sessionsHint}</p>

      <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
        {sessions.map((session) => {
          const Icon = KIND_ICONS[session.kind];
          return (
            <li key={session.handle} className="flex flex-wrap items-center gap-3 px-3 py-3 sm:px-4">
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                  session.current ? "bg-brand/10 text-brand" : "bg-surface text-muted ring-1 ring-line"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                  <span dir="ltr">{session.title}</span>
                  {session.current && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      {a.thisDevice}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {session.lastActive} · {session.signedIn}
                </p>
              </div>
              {!session.current && (
                <form action={action}>
                  <input type="hidden" name="locale" value={copy.locale} />
                  <input type="hidden" name="intent" value="one" />
                  <input type="hidden" name="handle" value={session.handle} />
                  <button type="submit" className="btn btn-outline h-8 px-3 text-xs" disabled={pending}>
                    {a.signOutDevice}
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 space-y-3">
        <FormMessage state={state} />
        {others > 1 && (
          <form action={action}>
            <input type="hidden" name="locale" value={copy.locale} />
            <input type="hidden" name="intent" value="others" />
            <button type="submit" className="btn btn-outline" disabled={pending}>
              <LogOutIcon className="h-4 w-4 rtl:-scale-x-100" />
              {a.signOutOthers}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

/** Closes the online account after the password and a tick box confirm it. */
export function CloseAccountForm() {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const [state, action, pending] = useActionState<AccountFormState, FormData>(closeAccountAction, null);

  return (
    <form action={action} className="card border-red-100 p-5 sm:p-6">
      <input type="hidden" name="locale" value={copy.locale} />
      <h2 className="text-base font-bold text-ink">{a.closeTitle}</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{a.closeHint}</p>
      <div className="mt-5 grid gap-4 sm:max-w-sm">
        <PasswordField id="close-password" name="password" label={a.closePassword} autoComplete="current-password" />
        <label className="flex items-start gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4 shrink-0 accent-[#f10e0e]" required />
          {a.closeConfirm}
        </label>
      </div>
      <div className="mt-5 space-y-3">
        <FormMessage state={state} />
        <button type="submit" className="btn btn-outline border-red-200 text-red-700 hover:border-red-400" disabled={pending}>
          <TrashIcon className="h-4 w-4" />
          {pending ? a.closing : a.closeAccount}
        </button>
      </div>
    </form>
  );
}
