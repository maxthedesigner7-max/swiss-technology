import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/account/auth-shell";
import { ForgotPasswordForm, LoginForm, RegisterForm, ResetPasswordForm } from "@/components/account/auth-forms";
import { OrderCard } from "@/components/account/order-card";
import { ClaimOrderForm } from "@/components/account/order-actions";
import { PasswordForm, ProfileForm, SignOutCard } from "@/components/account/profile-forms";
import {
  ArrowRightIcon,
  HeartIcon,
  PackageIcon,
  PencilIcon,
  TruckIcon,
  WalletIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { WishlistView } from "@/components/wishlist-view";
import { accountCopy } from "@/i18n/account-copy";
import { accountOrders, accountStats, orderFilterCounts, parseOrderFilter, type OrderFilter } from "@/lib/account";
import { accountBase, customerForResetToken, getCustomer, requireCustomer, safeNext } from "@/lib/customer-auth";
import { formatAED } from "@/lib/format";
import { whatsappLink } from "@/lib/site";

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

function EmptyOrders({ locale }: { locale: Locale }) {
  const a = accountCopy(locale);
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-rule bg-surface/60 px-6 py-14 text-center">
      <span className="animate-float grid h-14 w-14 place-items-center rounded-full bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
        <PackageIcon className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-ink">{a.noOrdersTitle}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{a.noOrdersHint}</p>
      <Link href={`${locale === "ar" ? "/ar" : ""}/shop`} className="btn btn-primary mt-5">
        {a.startShopping}
        <ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />
      </Link>
    </div>
  );
}

export async function OverviewView({ locale }: { locale: Locale }) {
  const base = accountBase(locale);
  const customer = await requireCustomer(locale, base);
  const a = accountCopy(locale);
  const [stats, recent] = await Promise.all([
    accountStats(customer.id),
    accountOrders(customer.id, locale, { take: 3 }),
  ]);

  const tiles = [
    { label: a.statOrders, value: String(stats.orders), icon: PackageIcon, href: `${base}/orders` },
    { label: a.statActive, value: String(stats.active), icon: TruckIcon, href: `${base}/orders?show=active` },
    { label: a.statSpent, value: formatAED(stats.spent), icon: WalletIcon, href: `${base}/orders?show=done` },
    { label: a.statSaved, value: String(stats.saved), icon: HeartIcon, href: `${base}/wishlist` },
  ];

  return (
    <div className="space-y-8">
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link href={tile.href} className="card group flex h-full items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                <tile.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-lg font-bold text-ink" dir="ltr">
                  {tile.value}
                </span>
                <span className="block truncate text-xs text-muted group-hover:text-brand">{tile.label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">{a.recentOrders}</h2>
          {recent.length > 0 && (
            <Link href={`${base}/orders`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
              {a.viewAllOrders}
              <ArrowRightIcon className="h-4 w-4 rtl:-scale-x-100" />
            </Link>
          )}
        </div>
        {recent.length > 0 ? (
          <div className="space-y-4">
            {recent.map((order) => (
              <OrderCard key={order.id} order={order} locale={locale} compact />
            ))}
          </div>
        ) : (
          <EmptyOrders locale={locale} />
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-ink">{a.yourDetails}</h2>
            <Link href={`${base}/profile`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
              <PencilIcon className="h-3.5 w-3.5" />
              {a.edit}
            </Link>
          </div>
          <div className="mt-3 space-y-1.5 text-sm">
            <p className="font-semibold text-ink">{customer.name}</p>
            <p className="text-muted" dir="ltr">
              <span className="inline-block">{customer.phone}</span>
            </p>
            <p className="text-muted">{customer.email}</p>
            <p className="pt-1 text-muted">
              {customer.address ? `${customer.address}${customer.emirate ? `, ${customer.emirate}` : ""}` : a.noAddress}
            </p>
          </div>
        </section>
        <section className="card flex flex-col justify-between gap-4 border-brand/20 bg-brand/[0.035] p-5">
          <div>
            <h2 className="text-base font-bold text-ink">{a.needHelp}</h2>
            <p className="mt-1 text-sm text-muted">{a.needHelpHint}</p>
          </div>
          <a
            href={whatsappLink("Hi Swiss Technology, I have a question about my account.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp self-start"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            {a.chatWhatsapp}
          </a>
        </section>
      </div>
    </div>
  );
}

export async function OrdersView({ locale, searchParams }: { locale: Locale; searchParams: Search }) {
  const base = accountBase(locale);
  const filter = parseOrderFilter(param(await searchParams, "show"));
  const customer = await requireCustomer(locale, `${base}/orders${filter === "all" ? "" : `?show=${filter}`}`);
  const a = accountCopy(locale);
  const [orders, counts] = await Promise.all([
    accountOrders(customer.id, locale, { filter }),
    orderFilterCounts(customer.id),
  ]);
  const filters: [OrderFilter, string][] = [
    ["all", a.filterAll],
    ["active", a.filterActive],
    ["done", a.filterDone],
    ["cancelled", a.filterCancelled],
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-normal text-ink">
        {a.ordersTitle} <span className="font-bold text-brand">{a.ordersAccent}</span>
      </h2>

      {counts.all > 0 && (
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            {filters.map(([key, label]) => (
              <li key={key} className="shrink-0">
                <Link
                  href={key === "all" ? `${base}/orders` : `${base}/orders?show=${key}`}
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
      )}

      {orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} locale={locale} />
          ))}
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

export async function AccountWishlistView({ locale }: { locale: Locale }) {
  await requireCustomer(locale, `${accountBase(locale)}/wishlist`);
  const a = accountCopy(locale);
  return (
    <div>
      <h2 className="text-2xl font-normal text-ink">
        <span className="font-bold text-brand">{a.wishlist}</span>
      </h2>
      <WishlistView embedded />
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
          emirate: customer.emirate ?? "",
          address: customer.address ?? "",
          marketingConsent: customer.marketingConsent,
        }}
      />
      <PasswordForm />
      <SignOutCard />
    </div>
  );
}
