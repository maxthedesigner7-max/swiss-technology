import { AccountNav } from "@/components/account/account-nav";
import { CheckIcon, MapPinIcon, ShieldCheckIcon, SparkleIcon, WhatsAppIcon } from "@/components/icons";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import type { CustomerAccount } from "@/lib/customer-auth";
import { whatsappLink } from "@/lib/site";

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
      <section className="border-b border-rule/80 bg-gradient-to-r from-surface via-white to-surface">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-4 sm:gap-4 sm:py-7">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative">
              <span
                className="grid h-13 w-13 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-dark text-lg font-bold text-white shadow-md shadow-brand/20 ring-2 ring-white sm:h-16 sm:w-16 sm:rounded-2xl sm:text-xl sm:ring-4"
                aria-hidden="true"
              >
                {initials(customer.name)}
              </span>
              <span
                className="absolute -bottom-1 -end-1 grid h-4.5 w-4.5 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-white sm:h-5 sm:w-5"
                title={a.memberBadge}
              >
                <CheckIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand ring-1 ring-brand/20 sm:px-2.5 sm:text-[11px]">
                  <SparkleIcon className="h-3 w-3" />
                  {a.vipMember}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:px-2.5 sm:text-[11px]">
                  <ShieldCheckIcon className="h-3 w-3" />
                  {a.memberBadge}
                </span>
              </div>

              <h1 className="mt-0.5 truncate text-xl font-bold leading-tight text-ink sm:mt-1 sm:text-[28px]">
                {a.greeting}{" "}
                <span className="text-brand">{customer.firstName}</span>
              </h1>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted sm:mt-1 sm:text-xs">
                {customer.accountCreatedAt && (
                  <span>
                    {fillCopy(a.memberSince, { date: formatAccountDate(customer.accountCreatedAt, locale, "long") })}
                  </span>
                )}
                {customer.emirate && (
                  <span className="inline-flex items-center gap-1 font-medium text-ink">
                    <MapPinIcon className="h-3.5 w-3.5 text-brand" />
                    {customer.emirate}, UAE
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="ms-auto flex flex-wrap items-center gap-2 sm:ms-0">
            <a
              href={whatsappLink(
                locale === "ar"
                  ? `مرحبًا سويس تكنولوجي، أنا العميل (${customer.name}) وأود الحصول على مساعدة بخصوص حسابي/طلباتي.`
                  : `Hi Swiss Technology, I am an account member (${customer.name}) and would like assistance with my account/orders.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp h-8.5 px-3 text-[11px] font-bold sm:h-10 sm:px-3.5 sm:text-xs"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {a.conciergeSupport}
            </a>
            <div className="hidden rounded-xl border border-line bg-white px-3 py-1.5 text-right text-xs shadow-2xs md:block">
              <span className="flex items-center gap-1.5 font-bold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                {a.storeStatusOpen}
              </span>
              <span className="block text-[11px] text-muted">{a.storeStatusHours}</span>
            </div>
          </div>
        </div>
      </section>

      {/* minmax(0, …) and min-w-0 let the column shrink to the screen: the tab
          strip scrolls sideways on phones instead of widening the page. */}
      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-4 py-4 sm:gap-10 sm:py-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0 lg:sticky lg:top-28">
          <AccountNav />
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
