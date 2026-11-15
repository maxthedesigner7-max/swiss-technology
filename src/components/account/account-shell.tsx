import { AccountNav } from "@/components/account/account-nav";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import type { CustomerAccount } from "@/lib/customer-auth";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase() || "•";
}

export function formatAccountDate(date: Date, locale: "en" | "ar", style: "long" | "medium" = "medium"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-AE" : "en-AE", {
    dateStyle: style,
    timeZone: "Asia/Dubai",
    numberingSystem: "latn",
  }).format(date);
}

/** Greeting band plus the account tabs around every signed-in account page. */
export function AccountShell({
  customer,
  locale,
  children,
}: {
  customer: CustomerAccount | null;
  locale: "en" | "ar";
  children: React.ReactNode;
}) {
  const a = accountCopy(locale);
  // Signed out: the page itself redirects to sign in; render nothing around it.
  if (!customer) return <>{children}</>;

  return (
    <>
      <section className="border-b border-rule">
        <div className="container-page flex items-center gap-4 py-6 sm:py-8">
          <span
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand text-lg font-bold text-white shadow-[0_10px_24px_-12px_rgba(227,6,19,0.8)]"
            aria-hidden="true"
          >
            {initials(customer.name)}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] text-muted">{a.accountEyebrow}</p>
            <h1 className="truncate text-2xl font-normal leading-tight text-ink sm:text-[28px]">
              {a.greeting}{" "}
              <span className="font-bold text-brand">{customer.firstName}</span>
            </h1>
            {customer.accountCreatedAt && (
              <p className="mt-0.5 text-xs text-faint">
                {fillCopy(a.memberSince, { date: formatAccountDate(customer.accountCreatedAt, locale, "long") })}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* minmax(0, …) and min-w-0 let the column shrink to the screen: the tab
          strip scrolls sideways on phones instead of widening the page. */}
      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-6 py-6 sm:py-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="min-w-0 lg:sticky lg:top-28">
          <AccountNav />
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
