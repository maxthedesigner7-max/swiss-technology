import Image from "@/components/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AddressBook } from "@/components/account/address-book";
import { formatAccountDate } from "@/components/account/account-shell";
import { AuthShell } from "@/components/account/auth-shell";
import { ForgotPasswordForm, LoginForm, RegisterForm, ResetPasswordForm } from "@/components/account/auth-forms";
import { OrderCard, OrderStatusPill, OrderTimeline } from "@/components/account/order-card";
import {
  BuyAgainButton,
  CancelOrderForm,
  ClaimOrderForm,
  CopyButton,
  ReturnRequestForm,
} from "@/components/account/order-actions";
import { PasswordForm, ProfileForm, SignOutCard } from "@/components/account/profile-forms";
import { CloseAccountForm, SessionsList } from "@/components/account/security-forms";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BellIcon,
  categoryIcon,
  ChevronRightIcon,
  CheckIcon,
  CreditCardIcon,
  DownloadIcon,
  HeartIcon,
  LockIcon,
  MapPinIcon,
  PackageIcon,
  PencilIcon,
  ReceiptIcon,
  SearchIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  StoreIcon,
  TagIcon,
  TruckIcon,
  UserIcon,
  WalletIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { WishlistView } from "@/components/wishlist-view";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import { dictionaries } from "@/i18n/copy";
import {
  accountAddresses,
  accountDevices,
  accountOrderDetail,
  accountOrders,
  accountStats,
  ADDRESS_MAX,
  orderFilterCounts,
  parseOrderFilter,
  wishlistPriceDrops,
  type AccountOrder,
  type OrderFilter,
} from "@/lib/account";
import {
  accountBase,
  customerForResetToken,
  customerSessions,
  getCustomer,
  requireCustomer,
  safeNext,
} from "@/lib/customer-auth";
import { formatAED } from "@/lib/format";
import { getStoreSettings } from "@/lib/settings";
import { cityName, MAPS_DIRECTIONS_URL, whatsappLink } from "@/lib/site";
import { describeUserAgent } from "@/lib/user-agent";
import { WARRANTY_MONTHS } from "@/lib/warranty";

type Locale = "en" | "ar";
type Search = Promise<Record<string, string | string[] | undefined>>;

function param(search: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const value = search[key];
  return typeof value === "string" ? value : undefined;
}

/** `next` for the forms: a safe same-site path, or "" for the account home. */
async function nextFrom(searchParams: Search, locale: Locale): Promise<string> {
  const raw = param(await searchParams, "next");
  return raw ? safeNext(raw, locale) : "";
}

// ── Signed out ──────────────────────────────────────────────────────────────

export async function LoginView({ locale, searchParams }: { locale: Locale; searchParams: Search }) {
  const next = await nextFrom(searchParams, locale);
  if (await getCustomer()) redirect(next || accountBase(locale));
  const a = accountCopy(locale);
  return (
    <AuthShell
      locale={locale}
      eyebrow={a.loginEyebrow}
      title={a.loginTitle}
      accent={a.loginAccent}
      subtitle={a.loginSubtitle}
      notice={next.includes("/checkout") ? a.checkoutNotice : undefined}
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}

export async function RegisterView({ locale, searchParams }: { locale: Locale; searchParams: Search }) {
  const next = await nextFrom(searchParams, locale);
  if (await getCustomer()) redirect(next || accountBase(locale));
  const a = accountCopy(locale);
  return (
    <AuthShell
      locale={locale}
      eyebrow={a.registerEyebrow}
      title={a.registerTitle}
      accent={a.registerAccent}
      subtitle={a.registerSubtitle}
      notice={next.includes("/checkout") ? a.checkoutNotice : undefined}
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}

export function ForgotView({ locale }: { locale: Locale }) {
  const a = accountCopy(locale);
  return (
    <AuthShell locale={locale} eyebrow={a.forgotEyebrow} title={a.forgotTitle} accent={a.forgotAccent} subtitle={a.forgotSubtitle}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}

export async function ResetView({ locale, searchParams }: { locale: Locale; searchParams: Search }) {
  const a = accountCopy(locale);
  const token = param(await searchParams, "token") ?? "";
  const valid = Boolean(await customerForResetToken(token));
  return (
    <AuthShell locale={locale} eyebrow={a.forgotEyebrow} title={a.resetTitle} accent={a.resetAccent} subtitle={a.resetSubtitle}>
      {valid ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="space-y-4">
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 ring-1 ring-red-100">
            {a.resetLinkInvalid}
          </p>
          <Link href={`${accountBase(locale)}/forgot`} className="btn-cta w-full">
            {a.requestNewLink}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}

// ── Signed in ───────────────────────────────────────────────────────────────

function shopBase(locale: Locale): string {
  return locale === "ar" ? "/ar" : "";
}

function SectionTitle({ title, accent, hint }: { title: string; accent: string; hint?: string }) {
  return (
    <div>
      <h2 className="text-2xl font-normal text-ink">
        {title && <>{title} </>}
        <span className="font-bold text-brand">{accent}</span>
      </h2>
      {hint && <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p>}
    </div>
  );
}

function EmptyOrders({ locale }: { locale: Locale }) {
  const a = accountCopy(locale);
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-rule bg-surface/60 px-6 py-14 text-center">
      <span className="animate-float grid h-14 w-14 place-items-center rounded-full bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
        <PackageIcon className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-ink">{a.noOrdersTitle}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{a.noOrdersHint}</p>
      <Link href={`${shopBase(locale)}/shop`} className="btn btn-primary mt-5">
        {a.startShopping}
        <ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />
      </Link>
    </div>
  );
}

type Alert = {
  key: string;
  tone: "brand" | "amber" | "emerald" | "sky";
  icon: React.ComponentType<{ className?: string }>;
  text: string;
  cta: string;
  href: string;
  external?: boolean;
};

const ALERT_TONES: Record<Alert["tone"], string> = {
  brand: "border-brand/25 bg-brand/[0.04]",
  amber: "border-amber-200 bg-amber-50/70",
  emerald: "border-emerald-200 bg-emerald-50/70",
  sky: "border-sky-200 bg-sky-50/70",
};

const ALERT_ICON_TONES: Record<Alert["tone"], string> = {
  brand: "bg-brand/10 text-brand",
  amber: "bg-amber-100 text-amber-800",
  emerald: "bg-emerald-100 text-emerald-700",
  sky: "bg-sky-100 text-sky-700",
};

/** Things that need the shopper: pay, collect, watch for the courier, a price drop. */
function orderAlerts(orders: AccountOrder[], drops: number, locale: Locale): Alert[] {
  const a = accountCopy(locale);
  const alerts: Alert[] = [];
  for (const order of orders) {
    if (order.cancelled || order.finished) continue;
    if (order.awaitingTransfer) {
      alerts.push({
        key: `pay-${order.id}`,
        tone: "amber",
        icon: WalletIcon,
        text: fillCopy(a.alertTransfer, { reference: order.reference, amount: formatAED(order.total) }),
        cta: a.alertTransferCta,
        href: order.detailPath,
      });
    } else if (order.stage === "ready") {
      alerts.push({
        key: `ready-${order.id}`,
        tone: "emerald",
        icon: StoreIcon,
        text: fillCopy(a.alertPickup, { reference: order.reference }),
        cta: a.alertPickupCta,
        href: MAPS_DIRECTIONS_URL,
        external: true,
      });
    } else if (order.stage === "shipped") {
      alerts.push({
        key: `ship-${order.id}`,
        tone: "sky",
        icon: TruckIcon,
        text: fillCopy(a.alertShipped, { reference: order.reference }),
        cta: a.alertShippedCta,
        href: order.detailPath,
      });
    }
  }
  if (drops > 0) {
    alerts.push({
      key: "drops",
      tone: "brand",
      icon: TagIcon,
      text: fillCopy(a.alertPriceDrop, { n: drops }),
      cta: a.alertPriceDropCta,
      href: `${accountBase(locale)}/wishlist`,
    });
  }
  return alerts.slice(0, 4);
}

export async function OverviewView({ locale }: { locale: Locale }) {
  const base = accountBase(locale);
  const customer = await requireCustomer(locale, base);
  const a = accountCopy(locale);
  const [stats, recent, active, drops, devices] = await Promise.all([
    accountStats(customer.id),
    accountOrders(customer.id, locale, { take: 4 }),
    accountOrders(customer.id, locale, { filter: "active", take: 10 }),
    wishlistPriceDrops(customer.id),
    accountDevices(customer.id, locale),
  ]);

  const activeWarranties = devices.filter((d) => d.isWarrantyActive).length;
  const alerts = orderAlerts(active, drops.length, locale);
  const spotlight = active.find((order) => !order.cancelled && !order.finished) ?? null;
  const recentList = recent.filter((order) => order.id !== spotlight?.id).slice(0, 3);

  const tiles = [
    {
      label: a.statOrders,
      value: String(stats.orders),
      icon: PackageIcon,
      href: `${base}/orders`,
      badge: null,
      sub: locale === "ar" ? "كل المشتريات" : "All purchases",
    },
    {
      label: a.statActive,
      value: String(stats.active),
      icon: TruckIcon,
      href: `${base}/orders?show=active`,
      badge: stats.active > 0 ? (locale === "ar" ? "شحن نشط" : "In transit") : null,
      sub: locale === "ar" ? "استلام أو توصيل" : "Pickup or delivery",
    },
    {
      label: a.statWarranties,
      value: String(activeWarranties),
      icon: ShieldCheckIcon,
      href: `${base}/devices`,
      badge: activeWarranties > 0 ? (locale === "ar" ? "سارٍ" : "Active") : null,
      sub: locale === "ar" ? `حتى ${WARRANTY_MONTHS} أشهر` : `Up to ${WARRANTY_MONTHS} months`,
    },
    {
      label: a.statSpent,
      value: formatAED(stats.spent),
      icon: WalletIcon,
      href: `${base}/orders?show=done`,
      badge: null,
      sub: locale === "ar" ? "أجهزة معتمدة" : "Certified Tech",
    },
  ];

  // A brand-new account has nothing to count yet: a welcome with three next steps stands in for the tiles of zeros.
  const firstVisit = stats.orders === 0;
  const welcomeSteps = [
    { key: "browse", label: a.stepBrowse, hint: a.stepBrowseHint, icon: StoreIcon, href: `${shopBase(locale)}/shop`, done: false },
    { key: "save", label: a.stepSave, hint: a.stepSaveHint, icon: HeartIcon, href: `${base}/wishlist`, done: false },
    { key: "address", label: a.stepAddress, hint: a.stepAddressHint, icon: MapPinIcon, href: `${base}/addresses`, done: Boolean(customer.address) },
  ];

  const shortcuts = [
    { label: a.devices, hint: a.shortcutDevices, icon: SmartphoneIcon, href: `${base}/devices` },
    { label: a.addresses, hint: a.shortcutAddresses, icon: MapPinIcon, href: `${base}/addresses` },
    { label: a.security, hint: a.shortcutSecurity, icon: LockIcon, href: `${base}/security` },
  ];

  return (
    <div className="space-y-5 sm:space-y-8">
      {alerts.length > 0 && (
        <ul className="space-y-2 sm:space-y-2.5" aria-label={a.myAccount}>
          {alerts.map((alert) => (
            <li
              key={alert.key}
              className={`anim-fade-up flex flex-col gap-2.5 rounded-xl border p-3.5 shadow-xs sm:flex-row sm:items-center sm:gap-3 sm:p-4 ${ALERT_TONES[alert.tone]}`}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <span className={`grid h-8 w-8 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-lg sm:rounded-xl shadow-2xs ${ALERT_ICON_TONES[alert.tone]}`}>
                  <alert.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <span className="text-xs sm:text-sm font-semibold text-ink leading-snug">{alert.text}</span>
              </span>
              {alert.external ? (
                <a
                  href={alert.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline h-8 px-3 text-xs font-bold sm:h-9 sm:px-3.5 sm:self-auto"
                >
                  <MapPinIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {alert.cta}
                </a>
              ) : (
                <Link href={alert.href} className="btn btn-outline h-8 px-3 text-xs font-bold sm:h-9 sm:px-3.5 sm:self-auto">
                  {alert.cta}
                  <ArrowRightIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 rtl:-scale-x-100" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {firstVisit && (
        <section className="card p-4 shadow-xs sm:p-6" aria-labelledby="account-welcome">
          <h2 id="account-welcome" className="text-lg font-bold text-ink sm:text-xl">
            {fillCopy(a.welcomeTitle, { name: customer.name.trim().split(/\s+/)[0] || customer.name })}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{a.welcomeHint}</p>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-3 sm:gap-3">
            {welcomeSteps.map((step) => (
              <li key={step.key}>
                <Link
                  href={step.href}
                  className="group flex h-full items-start gap-3 rounded-xl border border-line bg-surface/40 p-3.5 transition hover:border-brand/40 hover:bg-white"
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                      step.done ? "bg-emerald-100 text-emerald-700" : "bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white"
                    }`}
                  >
                    {step.done ? <CheckIcon className="h-4 w-4" /> : <step.icon className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink group-hover:text-brand">
                      {step.label}
                      {step.done && <span className="ms-2 text-xs font-semibold text-emerald-700">{a.stepDone}</span>}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{step.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Bento Stat Tiles */}
      {!firstVisit && (
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          {tiles.map((tile) => (
            <li key={tile.label}>
              <Link
                href={tile.href}
                className="card group flex h-full flex-col justify-between p-3 sm:p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-1 hover:ring-brand/30"
              >
                <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                  <span className="grid h-8 w-8 sm:h-10 sm:w-10 shrink-0 place-items-center rounded-lg sm:rounded-xl bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                    <tile.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  {tile.badge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200 sm:px-2 sm:text-[11px]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                      {tile.badge}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 sm:mt-3 min-w-0">
                  <span className="block truncate text-lg sm:text-xl font-bold tracking-tight text-ink" dir="ltr">
                    {tile.value}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] sm:text-xs font-semibold text-ink group-hover:text-brand">
                    {tile.label}
                  </span>
                  <span className="block truncate text-xs sm:text-xs text-muted">
                    {tile.sub}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {spotlight && (
        <section className="card overflow-hidden ring-1 ring-line/80 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-gradient-to-r from-surface via-white to-surface px-3.5 py-2.5 sm:px-5 sm:py-3">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand sm:px-2.5 sm:text-xs">
                <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-brand animate-ping" />
                {a.inProgressTitle}
              </span>
              <span className="font-mono text-xs sm:text-sm font-semibold text-ink" dir="ltr">
                {spotlight.reference}
              </span>
            </div>
            <OrderStatusPill order={spotlight} locale={locale} />
          </div>
          <div className="px-3 py-4 sm:px-6 sm:py-5">
            <OrderTimeline steps={spotlight.steps} locale={locale} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line px-3.5 py-2.5 sm:px-5 sm:py-3">
            <div className="flex -space-x-1.5 sm:-space-x-2 rtl:space-x-reverse">
              {spotlight.items.slice(0, 4).map((item) => (
                <span
                  key={item.id}
                  className="relative grid h-8 w-8 sm:h-10 sm:w-10 place-items-center overflow-hidden rounded-full bg-white ring-2 ring-white shadow-2xs"
                  title={item.name}
                >
                  {item.image ? (
                    <Image src={item.image} alt="" fill sizes="40px" className="object-contain p-0.5 sm:p-1" />
                  ) : (
                    <PackageIcon className="h-3.5 w-3.5 text-faint" />
                  )}
                </span>
              ))}
            </div>
            <Link href={spotlight.detailPath} className="btn btn-primary h-8 sm:h-9 px-3 sm:px-3.5 text-xs font-bold">
              {a.viewOrder}
              <ArrowRightIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 rtl:-scale-x-100" />
            </Link>
          </div>
        </section>
      )}

      {/* Quick Devices & Live Warranty Vault */}
      {devices.length > 0 && (
        <section className="card p-4 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line pb-3.5 sm:pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                  <ShieldCheckIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <h2 className="text-sm sm:text-base font-bold text-ink">{a.deviceVaultTitle}</h2>
              </div>
              <p className="mt-0.5 sm:mt-1 text-xs sm:text-xs text-muted">{a.deviceVaultHint}</p>
            </div>
            <Link
              href={`${base}/devices`}
              className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
            >
              <span>{locale === "ar" ? "عرض الأجهزة والضمانات" : "View all devices"}</span>
              <ChevronRightIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
            </Link>
          </div>

          <div className="mt-3.5 grid gap-2.5 sm:gap-3 sm:grid-cols-2">
            {devices.slice(0, 2).map((device) => (
              <div
                key={device.key}
                className="flex flex-col justify-between rounded-xl border border-line bg-surface/40 p-3 sm:p-4 transition hover:border-brand/30 hover:bg-white"
              >
                <div className="flex gap-2.5 sm:gap-3">
                  <span className="relative grid h-12 w-12 sm:h-14 sm:w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-line">
                    {device.image ? (
                      <Image src={device.image} alt="" fill sizes="56px" className="object-contain p-1" />
                    ) : (
                      <SmartphoneIcon className="h-5 w-5 text-faint" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs sm:text-sm font-bold text-ink">{device.name}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {device.serials[0] ? `SN: ${device.serials[0]}` : device.orderReference}
                    </p>
                    <span
                      className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${
                        device.isWarrantyActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-zinc-100 text-zinc-600 ring-zinc-200"
                      }`}
                    >
                      <ShieldCheckIcon className="h-3 w-3" />
                      {device.isWarrantyActive
                        ? fillCopy(a.warrantyDaysLeft, { days: device.warrantyDaysLeft })
                        : (locale === "ar" ? "انتهى الضمان" : "Expired")}
                    </span>
                  </div>
                </div>

                {device.isWarrantyActive && (
                  <div className="mt-2.5 sm:mt-3">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
                        style={{ width: `${device.warrantyPercentLeft}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Orders (a new account sees the welcome steps above instead of an empty list) */}
      {!firstVisit && (
        <section>
          <div className="mb-2.5 sm:mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-bold text-ink">{a.recentOrders}</h2>
            {stats.orders > 0 && (
              <Link href={`${base}/orders`} className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-brand hover:underline">
                {a.viewAllOrders}
                <ArrowRightIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 rtl:-scale-x-100" />
              </Link>
            )}
          </div>
          {recentList.length > 0 ? (
            <div className="space-y-3 sm:space-y-4">
              {recentList.map((order) => (
                <OrderCard key={order.id} order={order} locale={locale} compact />
              ))}
            </div>
          ) : !spotlight ? (
            <EmptyOrders locale={locale} />
          ) : null}
        </section>
      )}

      {/* Bottom Grid: Profile / Shortcuts / VIP Help */}
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        <section className="card p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm sm:text-base font-bold text-ink">{a.yourDetails}</h2>
            <Link href={`${base}/profile`} className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
              <PencilIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {a.edit}
            </Link>
          </div>
          <div className="mt-2.5 sm:mt-3 space-y-1 text-xs sm:text-sm">
            <p className="font-bold text-ink">{customer.name}</p>
            <p className="text-muted" dir="ltr">
              <span className="inline-block">{customer.phone}</span>
            </p>
            <p className="text-muted [overflow-wrap:anywhere]">{customer.email}</p>
          </div>
          <div className="mt-3.5 border-t border-line pt-2.5 sm:pt-3 text-xs sm:text-sm">
            <p className="text-[11px] sm:text-[11px] font-bold uppercase tracking-wider text-faint rtl:tracking-normal">{a.defaultAddress}</p>
            <p className="mt-0.5 text-xs text-muted [overflow-wrap:anywhere]">
              {customer.address ? `${customer.address}${customer.emirate ? `, ${customer.emirate}` : ""}` : a.noAddress}
            </p>
            <Link href={`${base}/addresses`} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              {a.manageAddresses}
              <ChevronRightIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
            </Link>
          </div>
        </section>

        <section className="card p-4 sm:p-5 shadow-xs">
          <h2 className="text-sm sm:text-base font-bold text-ink">{a.shortcutsTitle}</h2>
          <ul className="mt-1.5 sm:mt-2 divide-y divide-line">
            {shortcuts.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="group flex items-center gap-2.5 sm:gap-3 py-2 sm:py-2.5">
                  <span className="grid h-8 w-8 sm:h-9 sm:w-9 shrink-0 place-items-center rounded-xl bg-surface text-brand ring-1 ring-line transition group-hover:bg-brand group-hover:text-white">
                    <item.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs sm:text-sm font-semibold text-ink group-hover:text-brand">{item.label}</span>
                    <span className="block truncate text-xs sm:text-xs text-muted">{item.hint}</span>
                  </span>
                  <ChevronRightIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-faint rtl:-scale-x-100" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card flex flex-col justify-between gap-3 sm:gap-4 border-brand/20 bg-gradient-to-br from-brand/[0.04] to-surface p-4 sm:p-5 shadow-xs md:col-span-2 xl:col-span-1">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] sm:text-[11px] font-bold text-brand">
              <ShieldCheckIcon className="h-3 w-3" />
              {a.vipMember}
            </span>
            <h2 className="mt-1.5 sm:mt-2 text-sm sm:text-base font-bold text-ink">{a.needHelp}</h2>
            <p className="mt-0.5 sm:mt-1 text-xs leading-relaxed text-muted">{a.needHelpHint}</p>
          </div>
          <a
            href={whatsappLink(
              locale === "ar"
                ? `مرحبًا، أنا (${customer.name}) وأود الحصول على استشارة فورية بخصوص حسابي أو أجهزتي.`
                : `Hi Swiss Technology, I am (${customer.name}) and need instant support regarding my account or devices.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp self-start text-xs font-bold"
          >
            <WhatsAppIcon className="h-4 w-4" />
            {a.chatWhatsapp}
          </a>
        </section>
      </div>
    </div>
  );
}

export async function OrdersView({ locale, searchParams }: { locale: Locale; searchParams: Search }) {
  const base = accountBase(locale);
  const search = await searchParams;
  const filter = parseOrderFilter(param(search, "show"));
  const q = (param(search, "q") ?? "").trim().slice(0, 80);
  const query = new URLSearchParams({ ...(filter === "all" ? {} : { show: filter }), ...(q ? { q } : {}) }).toString();
  const customer = await requireCustomer(locale, `${base}/orders${query ? `?${query}` : ""}`);
  const a = accountCopy(locale);
  const [orders, counts] = await Promise.all([
    accountOrders(customer.id, locale, { filter, q }),
    orderFilterCounts(customer.id),
  ]);
  const filters: [OrderFilter, string][] = [
    ["all", a.filterAll],
    ["active", a.filterActive],
    ["done", a.filterDone],
    ["cancelled", a.filterCancelled],
  ];
  const filterHref = (key: OrderFilter, withSearch = true) => {
    const params = new URLSearchParams({
      ...(key === "all" ? {} : { show: key }),
      ...(q && withSearch ? { q } : {}),
    }).toString();
    return `${base}/orders${params ? `?${params}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <SectionTitle title={a.ordersTitle} accent={a.ordersAccent} />

      {counts.all > 0 && (
        <div className="space-y-3">
          <form method="get" role="search" className="flex gap-2">
            {filter !== "all" && <input type="hidden" name="show" value={filter} />}
            <div className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                maxLength={80}
                placeholder={a.searchPlaceholder}
                aria-label={a.searchOrders}
                className="field ps-9"
              />
            </div>
            <button type="submit" className="btn btn-outline shrink-0">
              {a.searchButton}
            </button>
          </form>

          <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex gap-2">
              {filters.map(([key, label]) => (
                <li key={key} className="shrink-0">
                  <Link
                    href={filterHref(key)}
                    aria-current={filter === key ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition ${
                      filter === key ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-line hover:ring-faint"
                    }`}
                  >
                    {label}
                    <span className={`text-xs ${filter === key ? "text-white/70" : "text-faint"}`}>{counts[key]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} locale={locale} />
          ))}
        </div>
      ) : q ? (
        <div className="rounded-lg border border-dashed border-rule bg-surface/60 px-4 py-10 text-center text-sm text-muted">
          <p>{fillCopy(a.noSearchResults, { q })}</p>
          <Link href={filterHref(filter, false)} className="mt-2 inline-block font-semibold text-brand hover:underline">
            {a.clearSearch}
          </Link>
        </div>
      ) : counts.all > 0 ? (
        <p className="rounded-lg border border-dashed border-rule bg-surface/60 px-4 py-10 text-center text-sm text-muted">{a.noneInFilter}</p>
      ) : (
        <EmptyOrders locale={locale} />
      )}

      <section className="card p-5 sm:p-6">
        <h3 className="text-base font-bold text-ink">{a.claimTitle}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">{a.claimHint}</p>
        <ClaimOrderForm defaultPhone={customer.phone} />
      </section>
    </div>
  );
}

function Row({ label, value, strong = false, tone = "" }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "border-t border-line pt-2 text-base" : ""} ${tone}`}>
      <dt className={strong ? "font-semibold text-ink" : tone ? "" : "text-muted"}>{label}</dt>
      <dd className={strong ? "font-bold text-ink" : "font-medium text-ink"} dir="ltr">
        {value}
      </dd>
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint rtl:tracking-normal">{children}</h2>;
}

export async function OrderDetailView({ locale, params }: { locale: Locale; params: Promise<{ reference: string }> }) {
  const base = accountBase(locale);
  const { reference: raw } = await params;
  let reference = raw;
  try {
    reference = decodeURIComponent(raw);
  } catch {
    /* keep as given */
  }
  const customer = await requireCustomer(locale, `${base}/orders/${encodeURIComponent(reference)}`);
  const settings = await getStoreSettings();
  const order = await accountOrderDetail(customer.id, reference, locale, settings.returnWindowDays);
  if (!order) notFound();

  const a = accountCopy(locale);
  const copy = dictionaries[locale];
  const t = copy.receipt;
  const paymentMethods = t.paymentMethods as Record<string, string>;
  const paymentStatuses = t.paymentStatuses as Record<string, string>;
  const prefix = shopBase(locale);
  const pickup = order.fulfillment === "pickup";
  const units = order.items.reduce((sum, item) => sum + item.qty, 0);
  const again = order.items
    .filter((item) => item.available && item.slug)
    .map((item) => ({ slug: item.slug!, qty: Math.min(item.qty, item.stock) }));
  const returnable = order.items
    .filter((item) => item.returnable > 0)
    .map((item) => ({ id: item.id, name: item.name, returnable: item.returnable }));
  const storeLine = `${settings.storeName}, ${settings.street}, ${cityName(settings.city, locale)}`;

  return (
    <div className="space-y-5">
      <Link href={`${base}/orders`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-brand">
        <ArrowLeftIcon className="h-4 w-4 rtl:-scale-x-100" />
        {a.backToOrders}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">{a.orderLabel}</p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-2xl font-bold text-ink" dir="ltr">
              {order.reference}
            </h2>
            <CopyButton value={order.reference} label={a.orderReference} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {fillCopy(a.placedOn, { date: formatAccountDate(order.createdAt, locale, "long") })} ·{" "}
            {fillCopy(a.itemsCount, { n: units })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={order.receiptPath} className="btn btn-outline h-9 px-3 text-xs font-semibold">
            <ReceiptIcon className="h-4 w-4 text-brand" />
            <span>{a.downloadInvoice}</span>
          </Link>
          <OrderStatusPill order={order} locale={locale} />
        </div>
      </header>

      <section className="card p-5 sm:p-6">
        <Eyebrow>{a.progressTitle}</Eyebrow>
        {order.cancelled ? (
          <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm">
            <p className="font-semibold text-ink">{a.orderCancelled}</p>
            <p className="mt-1 text-muted">{fillCopy(a.orderCancelledHint, { reference: order.reference })}</p>
          </div>
        ) : (
          <div className="mt-5">
            <OrderTimeline steps={order.steps} locale={locale} vertical />
          </div>
        )}

        {!order.cancelled && order.awaitingTransfer && (
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <WalletIcon className="h-4 w-4 text-amber-700" />
              {a.bankTitle}
            </p>
            {settings.bankDetails ? (
              <p className="mt-2 whitespace-pre-line rounded-md bg-white px-3 py-2 font-mono text-[13px] text-ink ring-1 ring-amber-200" dir="ltr">
                {settings.bankDetails}
              </p>
            ) : (
              <p className="mt-1 text-muted">{a.bankMissing}</p>
            )}
            <p className="mt-2 text-muted">{fillCopy(a.bankHint, { reference: order.reference })}</p>
            <a
              href={whatsappLink(fillCopy(a.transferMessage, { reference: order.reference }))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp mt-3 h-9 px-3 text-[13px]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              {a.sendTransferProof}
            </a>
          </div>
        )}

        {!order.cancelled && !order.finished && order.stage === "ready" && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <StoreIcon className="h-4 w-4 text-emerald-700" />
              {storeLine}
            </p>
            <p className="mt-1 text-muted">{a.readyHint}</p>
            <a
              href={MAPS_DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              <MapPinIcon className="h-3.5 w-3.5" />
              {a.directions}
            </a>
          </div>
        )}

        {!order.cancelled && order.trackingNumber && (
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-line bg-surface/60 px-4 py-3 text-sm">
            {order.carrier && (
              <p>
                <span className="text-muted">{a.carrier}: </span>
                <span className="font-semibold text-ink">{order.carrier}</span>
              </p>
            )}
            <p className="flex items-center gap-1">
              <span className="text-muted">{a.trackingNumber}: </span>
              <span className="font-mono font-semibold text-ink" dir="ltr">
                {order.trackingNumber}
              </span>
              <CopyButton value={order.trackingNumber} label={a.trackingNumber} />
            </p>
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr] lg:items-start">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="border-b border-line bg-surface/60 px-4 py-3 sm:px-5">
              <h2 className="text-sm font-bold text-ink">{a.itemsTitle}</h2>
            </div>
            <ul className="divide-y divide-line px-4 sm:px-5">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-3 py-4">
                  <span className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-md bg-white ring-1 ring-line">
                    {item.image ? (
                      <Image src={item.image} alt="" fill sizes="64px" className="object-contain p-1" />
                    ) : (
                      <PackageIcon className="h-5 w-5 text-faint" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      {item.slug && item.available ? (
                        <Link href={`${prefix}/products/${item.slug}`} className="text-sm font-medium text-ink hover:text-brand [overflow-wrap:anywhere]">
                          {item.name}
                        </Link>
                      ) : (
                        <p className="text-sm font-medium text-ink [overflow-wrap:anywhere]">{item.name}</p>
                      )}
                      <p className="shrink-0 text-sm font-semibold text-ink">{formatAED(item.price * item.qty)}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {/* Kept as separate bidi runs, or in Arabic the badge's number joins the price. */}
                      <span dir="ltr">
                        {item.qty} × {formatAED(item.price)}
                      </span>
                      {item.returned > 0 && (
                        <span className="ms-2 inline-block rounded-full bg-violet-50 px-2 py-0.5 font-semibold text-violet-700 ring-1 ring-violet-200">
                          {fillCopy(a.onReturn, { n: item.returned })}
                        </span>
                      )}
                    </p>
                    {item.serials.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {item.serials.map((serial) => (
                          <li key={serial} className="inline-flex items-center gap-1 rounded-md bg-surface py-0.5 ps-2 text-xs ring-1 ring-line">
                            <span className="text-faint">{a.serial}:</span>
                            <span className="font-mono font-semibold text-ink" dir="ltr">
                              {serial}
                            </span>
                            <CopyButton value={serial} label={a.serial} className="!px-1 [&>span]:sr-only" />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {order.returns.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-bold text-ink">{a.returnsTitle}</h2>
              <ul className="mt-3 space-y-3">
                {order.returns.map((entry) => (
                  <li key={entry.id} className="rounded-lg border border-line p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-ink">
                        {entry.items.map((line) => `${line.name} ×${line.qty}`).join(", ")}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                          entry.status === "refunded"
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : entry.status === "rejected"
                              ? "bg-zinc-100 text-zinc-600 ring-zinc-200"
                              : "bg-amber-50 text-amber-800 ring-amber-200"
                        }`}
                      >
                        {a.returnStatus[entry.status] ?? entry.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {fillCopy(a.returnRequestedOn, { date: formatAccountDate(entry.createdAt, locale) })} ·{" "}
                      {a.returnReasons[entry.reason] ?? entry.reason}
                      {entry.status === "refunded" && entry.refundAmount > 0 && (
                        <> · {fillCopy(a.returnRefund, { amount: formatAED(entry.refundAmount) })}</>
                      )}
                    </p>
                    {entry.fromCustomer && entry.notes && (
                      <p className="mt-1.5 whitespace-pre-line text-xs text-ink-soft">“{entry.notes}”</p>
                    )}
                    {entry.status === "requested" && (
                      <p className="mt-2 border-t border-line pt-2 text-xs leading-relaxed text-muted">{a.returnUnderReviewHint}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {order.canRequestReturn && order.returnDeadline ? (
            <ReturnRequestForm
              reference={order.reference}
              lines={returnable}
              deadline={formatAccountDate(order.returnDeadline, locale, "long")}
            />
          ) : order.returnWindowClosed && order.returnDeadline ? (
            <p className="rounded-lg border border-dashed border-rule bg-surface/60 px-4 py-3 text-sm text-muted">
              {fillCopy(a.returnClosed, { date: formatAccountDate(order.returnDeadline, locale, "long") })}
            </p>
          ) : null}
        </div>

        <aside className="space-y-5">
          <section className="card p-5">
            <Eyebrow>{a.summaryTitle}</Eyebrow>
            <dl className="mt-3 space-y-2 text-sm">
              <Row label={copy.checkout.subtotal} value={formatAED(order.subtotal)} />
              {!pickup && (
                <Row label={copy.checkout.delivery} value={order.deliveryFee === 0 ? copy.checkout.free : formatAED(order.deliveryFee)} />
              )}
              {order.discountAmount > 0 && (
                <Row
                  label={`${copy.checkout.discount}${order.discountCode ? ` (${order.discountCode})` : ""}`}
                  value={`−${formatAED(order.discountAmount)}`}
                  tone="text-emerald-700"
                />
              )}
              <Row label={copy.checkout.total} value={formatAED(order.total)} strong />
              {order.refundedAmount > 0 && (
                <>
                  <Row label={t.refunded} value={`−${formatAED(order.refundedAmount)}`} tone="text-violet-700" />
                  <Row label={t.totalPaidAfterRefund} value={formatAED(order.total - order.refundedAmount)} strong />
                </>
              )}
            </dl>
          </section>

          <section className="card divide-y divide-line">
            <div className="p-5">
              <Eyebrow>{a.paymentTitle}</Eyebrow>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink">
                <CreditCardIcon className="h-4 w-4 text-brand" />
                {paymentMethods[order.paymentMethod] ?? order.paymentMethod}
              </p>
              <p className="mt-1 text-sm text-muted">
                {order.paidAt && order.paymentStatus === "paid"
                  ? fillCopy(a.paidOn, { date: formatAccountDate(order.paidAt, locale) })
                  : (paymentStatuses[order.paymentStatus] ?? order.paymentStatus)}
              </p>
            </div>
            <div className="p-5">
              <Eyebrow>{pickup ? a.pickupTitle : a.deliveryTitle}</Eyebrow>
              <p className="mt-2 flex items-start gap-2 text-sm text-ink">
                {pickup ? (
                  <StoreIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                ) : (
                  <TruckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                )}
                <span className="[overflow-wrap:anywhere]">
                  {pickup ? storeLine : `${order.address ?? "—"}${order.emirate ? `, ${order.emirate}` : ""}`}
                </span>
              </p>
              {order.deliveredAt && order.finished && (
                <p className="mt-1 text-sm text-muted">
                  {fillCopy(pickup ? a.collectedOn : a.deliveredOn, { date: formatAccountDate(order.deliveredAt, locale) })}
                </p>
              )}
            </div>
            <div className="p-5">
              <Eyebrow>{a.contactTitle}</Eyebrow>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink">
                <UserIcon className="h-4 w-4 text-brand" />
                {order.customer}
              </p>
              <p className="mt-1 text-sm text-muted" dir="ltr">
                <span className="inline-block">{order.phone}</span>
              </p>
              {order.email && <p className="text-sm text-muted [overflow-wrap:anywhere]">{order.email}</p>}
            </div>
            {order.notes && (
              <div className="p-5">
                <Eyebrow>{a.notesTitle}</Eyebrow>
                <p className="mt-2 whitespace-pre-line text-sm text-muted">{order.notes}</p>
              </div>
            )}
          </section>

          <div className="grid gap-2">
            <Link href={order.receiptPath} className="btn btn-outline">
              <ReceiptIcon className="h-4 w-4" />
              {a.printReceipt}
            </Link>
            <a
              href={whatsappLink(fillCopy(a.askAboutOrder, { reference: order.reference }))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              {t.askOnWhatsapp}
            </a>
            {again.length > 0 && (
              <div className="grid [&>button]:h-11">
                <BuyAgainButton lines={again} />
              </div>
            )}
          </div>

          {order.canCancel && <CancelOrderForm reference={order.reference} />}
        </aside>
      </div>
    </div>
  );
}

export async function DevicesView({ locale }: { locale: Locale }) {
  const base = accountBase(locale);
  const customer = await requireCustomer(locale, `${base}/devices`);
  const a = accountCopy(locale);
  const devices = await accountDevices(customer.id, locale);
  const prefix = shopBase(locale);
  const isAr = locale === "ar";

  return (
    <div className="space-y-6">
      <SectionTitle title={a.devicesTitle} accent={a.devicesAccent} hint={a.devicesHint} />

      {/* Warranty Trust Banner */}
      <section className="card overflow-hidden border-brand/20 bg-gradient-to-br from-brand/[0.04] via-surface to-surface p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-md shadow-brand/20">
              <ShieldCheckIcon className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {isAr ? "الضمان" : "Warranty"}
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-bold text-ink sm:text-lg">{a.warrantyBannerTitle}</h3>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm leading-relaxed text-muted">{a.warrantyBannerHint}</p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-line/80 pt-4 sm:grid-cols-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-emerald-100/70 text-emerald-700">✓</span>
            <span>{isAr ? "تغطية العتاد والبرمجيات" : "Hardware & software cover"}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-emerald-100/70 text-emerald-700">✓</span>
            <span>{isAr ? "المدة تُؤكَّد قبل الشراء" : "Period confirmed before you buy"}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-emerald-100/70 text-emerald-700">✓</span>
            <span>{isAr ? "مساعدة عبر واتساب" : "Help on WhatsApp"}</span>
          </div>
        </div>
      </section>

      {devices.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-dashed border-rule bg-surface/60 px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
            <SmartphoneIcon className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-ink">{a.noDevicesTitle}</h3>
          <p className="mt-1 max-w-sm text-sm text-muted">{a.noDevicesHint}</p>
          <Link href={`${prefix}/shop`} className="btn btn-primary mt-5">
            {a.startShopping}
            <ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {devices.map((device) => {
            const Fallback = categoryIcon(device.category ?? "", device.name);
            const claimText = device.serials.length
              ? fillCopy(a.warrantyMessageClaim, { name: device.name, serial: device.serials.join(", "), reference: device.orderReference })
              : fillCopy(a.warrantyMessageClaimNoSerial, { name: device.name, reference: device.orderReference });

            return (
              <li key={device.key} className="card flex flex-col justify-between gap-4 p-5 shadow-xs transition hover:shadow-md">
                <div className="space-y-4">
                  <div className="flex gap-3.5">
                    <span className="relative grid h-18 w-18 shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-line shadow-2xs">
                      {device.image ? (
                        <Image src={device.image} alt="" fill sizes="72px" className="object-contain p-1.5" />
                      ) : (
                        <Fallback className="h-7 w-7 text-faint" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        {device.slug ? (
                          <Link href={`${prefix}/products/${device.slug}`} className="text-sm font-bold text-ink hover:text-brand [overflow-wrap:anywhere]">
                            {device.name}
                            {device.qty > 1 && <span className="font-normal text-muted"> × {device.qty}</span>}
                          </Link>
                        ) : (
                          <p className="text-sm font-bold text-ink [overflow-wrap:anywhere]">
                            {device.name}
                            {device.qty > 1 && <span className="font-normal text-muted"> × {device.qty}</span>}
                          </p>
                        )}
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${
                            device.received ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-amber-200"
                          }`}
                        >
                          {device.received
                            ? device.pickup
                              ? a.collected
                              : a.withYou
                            : device.pickup
                              ? a.toCollect
                              : a.onItsWay}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {fillCopy(a.boughtOn, { date: formatAccountDate(device.purchasedAt, locale) })} ·{" "}
                        <Link href={device.orderPath} className="font-mono font-semibold text-ink hover:text-brand" dir="ltr">
                          {device.orderReference}
                        </Link>
                      </p>
                    </div>
                  </div>

                  {/* Digital Warranty Vault Progress Card */}
                  <div className="rounded-xl border border-line bg-surface/50 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-bold text-ink">
                        <ShieldCheckIcon className={`h-4 w-4 ${device.isWarrantyActive ? "text-emerald-600" : "text-muted"}`} />
                        <span>{device.isWarrantyActive ? a.warrantyActive : a.warrantyExpired}</span>
                      </span>
                      <span className="text-[11px] font-semibold text-muted">
                        {device.isWarrantyActive
                          ? fillCopy(a.warrantyDaysLeft, { days: device.warrantyDaysLeft })
                          : (isAr ? "انتهى الضمان" : "Expired")}
                      </span>
                    </div>

                    {device.isWarrantyActive && (
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-line">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                          style={{ width: `${device.warrantyPercentLeft}%` }}
                        />
                      </div>
                    )}

                    <p className="mt-2 text-xs text-muted">
                      {fillCopy(a.warrantyExpiresOn, { date: formatAccountDate(device.warrantyExpiresAt, locale, "long") })}
                    </p>
                  </div>

                  {/* Serial / Certification Pill */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-brand/5 px-2 py-0.5 text-[11px] font-semibold text-brand ring-1 ring-brand/20">
                      <ShieldCheckIcon className="h-3 w-3" />
                      {a.warrantyCertifiedGrade}
                    </span>
                    {device.serials.length > 0 ? (
                      <ul className="flex min-w-0 flex-wrap gap-1.5">
                        {device.serials.map((serial) => (
                          <li key={serial} className="inline-flex items-center gap-1 rounded-md bg-surface py-0.5 ps-2 text-xs ring-1 ring-line">
                            <span className="text-faint">{a.serial}:</span>
                            <span className="font-mono font-semibold text-ink" dir="ltr">
                              {serial}
                            </span>
                            <CopyButton value={serial} label={a.serial} className="!px-1 [&>span]:sr-only" />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-muted">{a.serialOnRequest}</span>
                    )}
                  </div>
                </div>

                {/* Actions: Claim Warranty & Order Details */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <Link
                    href={device.orderPath}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand"
                  >
                    <span>{isAr ? "تفاصيل الطلب والإيصال" : "Order & Receipt"}</span>
                    <ChevronRightIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </Link>

                  <a
                    href={whatsappLink(claimText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp h-8.5 px-3.5 text-xs font-bold"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    {a.warrantyClaimBtn}
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export async function AccountWishlistView({ locale }: { locale: Locale }) {
  const customer = await requireCustomer(locale, `${accountBase(locale)}/wishlist`);
  const a = accountCopy(locale);
  const drops = await wishlistPriceDrops(customer.id);
  const prefix = shopBase(locale);
  return (
    <div>
      <SectionTitle title="" accent={a.wishlist} />
      {drops.length > 0 && (
        <section className="mt-5 rounded-lg border border-brand/25 bg-brand/[0.04] p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <BellIcon className="h-4 w-4 text-brand" />
            {fillCopy(a.alertPriceDrop, { n: drops.length })}
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {drops.slice(0, 6).map((drop) => (
              <li key={drop.slug}>
                <Link
                  href={`${prefix}/products/${drop.slug}`}
                  className="flex items-center gap-3 rounded-md bg-white p-2 ring-1 ring-line transition hover:ring-brand/40"
                >
                  <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded bg-white">
                    {drop.image ? (
                      <Image src={drop.image} alt="" fill sizes="44px" className="object-contain p-0.5" />
                    ) : (
                      <TagIcon className="h-4 w-4 text-faint" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{drop.name}</span>
                    <span className="block text-xs" dir="ltr">
                      <span className="text-faint line-through">{formatAED(drop.was)}</span>{" "}
                      <strong className="text-deal">{formatAED(drop.now)}</strong>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <WishlistView embedded />
    </div>
  );
}

export async function AddressesView({ locale }: { locale: Locale }) {
  const customer = await requireCustomer(locale, `${accountBase(locale)}/addresses`);
  const a = accountCopy(locale);
  const addresses = await accountAddresses(customer);
  return (
    <div className="space-y-6">
      <SectionTitle title={a.addressesTitle} accent={a.addressesAccent} hint={a.addressesHint} />
      <AddressBook addresses={addresses} max={ADDRESS_MAX} />
    </div>
  );
}

export async function ProfileView({ locale }: { locale: Locale }) {
  const customer = await requireCustomer(locale, `${accountBase(locale)}/profile`);
  return (
    <div className="space-y-5">
      <ProfileForm
        defaults={{
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
          marketingConsent: customer.marketingConsent,
        }}
      />
    </div>
  );
}

function relativeTime(date: Date, locale: Locale): string {
  const format = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-AE" : "en-AE", {
    numeric: "auto",
    numberingSystem: "latn",
  } as Intl.RelativeTimeFormatOptions);
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return format.format(0, "second");
  if (abs < 3600) return format.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return format.format(Math.round(seconds / 3600), "hour");
  return format.format(Math.round(seconds / 86400), "day");
}

export async function SecurityView({ locale }: { locale: Locale }) {
  const customer = await requireCustomer(locale, `${accountBase(locale)}/security`);
  const a = accountCopy(locale);
  const sessions = await customerSessions(customer.id);
  const rows = sessions.map((session) => {
    const agent = describeUserAgent(session.userAgent);
    return {
      handle: session.handle,
      title: [agent.browser, agent.os].filter(Boolean).join(" · ") || a.unknownBrowser,
      kind: agent.kind,
      lastActive: fillCopy(a.lastActive, { when: relativeTime(session.lastSeenAt, locale) }),
      signedIn: fillCopy(a.signedInOn, { date: formatAccountDate(session.createdAt, locale) }),
      current: session.current,
    };
  });

  return (
    <div className="space-y-5">
      <PasswordForm />
      <SessionsList sessions={rows} />
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-base font-bold text-ink">{a.dataTitle}</h2>
          <p className="mt-1 text-sm text-muted">{a.dataHint}</p>
        </div>
        <a href="/api/account/export" className="btn btn-outline shrink-0" download>
          <DownloadIcon className="h-4 w-4" />
          {a.downloadData}
        </a>
      </section>
      <SignOutCard />
      <CloseAccountForm />
    </div>
  );
}
