import { CheckIcon, InfoIcon, LockIcon, UserIcon } from "@/components/icons";
import { accountCopy } from "@/i18n/account-copy";

/**
 * The frame for sign in, sign up and password help: the form in a card on
 * one side, what an account gives you on the other (stacked on phones).
 */
export function AuthShell({
  locale,
  eyebrow,
  title,
  accent,
  subtitle,
  notice,
  children,
}: {
  locale: "en" | "ar";
  eyebrow: string;
  title: string;
  accent: string;
  subtitle: string;
  notice?: string;
  children: React.ReactNode;
}) {
  const a = accountCopy(locale);
  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mx-auto grid max-w-5xl items-start gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        <section className="card anim-fade-up p-5 sm:p-8">
          <p className="flex items-center gap-1.5 text-[13px] text-muted">
            <UserIcon className="h-4 w-4 text-brand" />
            {eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-normal leading-tight text-ink sm:text-[28px]">
            {title} <span className="font-bold text-brand">{accent}</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
          {notice && (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-notice px-3 py-2.5 text-sm text-ink">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-notice-ink" />
              {notice}
            </p>
          )}
          <div className="mt-6">{children}</div>
        </section>

        <aside className="anim-fade-up rounded-lg border border-line bg-surface/70 p-5 sm:p-7">
          <h2 className="text-base font-bold text-ink">{a.perksTitle}</h2>
          <ul className="mt-4 space-y-4">
            {a.perks.map(([title, body], index) => (
              <li key={title} className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-brand shadow-sm ring-1 ring-line">
                  {index === a.perks.length - 1 ? <LockIcon className="h-4 w-4" /> : <CheckIcon className="h-4 w-4" />}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
