"use client";

import { useCategories, useCategoryLabel } from "@/components/categories-provider";
import Image from "@/components/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AwardIcon,
  ChevronRightIcon,
  HeadsetIcon,
  ShieldCheckIcon,
  ClockIcon,
  CreditCardIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  StoreIcon,
  WalletIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { MAPS_DIRECTIONS_URL, MAPS_PLACE_URL, otherLanguagePath, SITE, whatsappLink } from "@/lib/site";
import { useCopy } from "@/i18n/provider";

const TRUST_ICONS = [ShieldCheckIcon, AwardIcon, StoreIcon, HeadsetIcon];

const PAYMENT_ICONS = { "cash-on-delivery": WalletIcon, "pay-in-store": StoreIcon, "bank-transfer": CreditCardIcon } as const;

/**
 * The storefront footer in the big-retailer layout: dense link columns with
 * the ways to pay (only those switched on in Settings, as at checkout) and
 * where to find us, a grey "more from us" strip, and a
 * slim copyright bar with the logo. On phones the link columns fold into
 * groups that open on tap; where to find us stays open. The four promises
 * along the top are left off the home page, which has its own block of them.
 */
export function SiteFooter({ payments = ["pay-in-store"] }: { payments?: string[] }) {
  const year = new Date().getFullYear();
  const copy = useCopy();
  const t = copy.store;
  const base = copy.base;
  const pathname = usePathname();
  const categories = useCategories();
  const categoryLabel = useCategoryLabel();

  const heading = "text-sm font-bold text-ink";
  const link = "text-sm text-ink-soft transition hover:text-brand";
  const moreHrefs = [`${base}/bulk-orders`, `${base}/track`, MAPS_DIRECTIONS_URL];
  const onHome = pathname === `${base}/` || pathname === base || pathname === "/";

  return (
    <footer className="mt-16 border-t border-rule bg-white print:hidden">
      {/* Why shop with us: the four promises, each with its icon. */}
      {!onHome && (
      <div className="border-b border-rule bg-surface">
        <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-6 py-7 lg:grid-cols-4" aria-label={t.whyShop}>
          {t.usps.map((usp, index) => {
            const Icon = TRUST_ICONS[index] ?? ShieldCheckIcon;
            return (
              <li key={usp.title} className="group flex items-start gap-3">
                <span className="icon-tile icon-tile-fill h-12 w-12">
                  <Icon className="icon-nudge h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">{usp.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">{usp.body}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      )}

      <div className="container-page grid grid-cols-1 py-4 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10 sm:py-10 lg:grid-cols-[1fr_1fr_1fr_1.15fr_1.35fr]">
        <FooterGroup title={copy.footer.shop}>
          <ul className="space-y-3">
            {categories.slice(0, 6).map((category) => (
              <li key={category.key}>
                <Link prefetch={false} href={`${base}/shop?category=${category.key}`} className={link}>
                  {categoryLabel(category.key)}
                </Link>
              </li>
            ))}
            <li>
              <Link prefetch={false} href={`${base}/shop?deals=1&sort=discount`} className={link}>
                {t.deals}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/shop`} className={link}>
                {copy.footer.allListings}
              </Link>
            </li>
          </ul>
        </FooterGroup>

        <FooterGroup title={t.customerCare}>
          <ul className="space-y-3">
            <li>
              <Link prefetch={false} href={`${base}/track`} className={link}>
                {copy.nav.track}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/bulk-orders`} className={link}>
                {t.bulkOrders}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/faq`} className={link}>
                {copy.footer.faq}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/wishlist`} className={link}>
                {copy.nav.wishlist}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/terms`} className={link}>
                {copy.footer.terms}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/privacy`} className={link}>
                {copy.footer.privacy}
              </Link>
            </li>
          </ul>
        </FooterGroup>

        <FooterGroup title={copy.footer.company}>
          <ul className="space-y-3">
            <li>
              <Link prefetch={false} href={`${base}/about`} className={link}>
                {copy.footer.aboutUs}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/contact`} className={link}>
                {copy.footer.contact}
              </Link>
            </li>
            <li>
              <a href={MAPS_PLACE_URL} target="_blank" rel="noopener noreferrer" className={link}>
                {copy.home.visitTitle}
              </a>
            </li>
            <li>
              <Link prefetch={false} href={otherLanguagePath(pathname, copy.locale)} hrefLang={copy.locale === "ar" ? "en" : "ar"} className={link}>
                {copy.otherLanguageName}
              </Link>
            </li>
          </ul>
        </FooterGroup>

        <FooterGroup title={t.paymentTitle}>
          <ul className="grid gap-2">
            {(payments.filter((method) => method in PAYMENT_ICONS) as (keyof typeof PAYMENT_ICONS)[]).map((method) => {
              const Icon = PAYMENT_ICONS[method];
              return (
                <li key={method} className="flex items-center gap-2.5 rounded-md bg-surface px-3 py-2 text-[13px] font-semibold text-ink">
                  <Icon className="h-4 w-4 shrink-0 text-ink-soft" />
                  {copy.paymentMethods[method]}
                </li>
              );
            })}
          </ul>
        </FooterGroup>

        <div className="pt-6 sm:pt-0">
          <h3 className={heading}>{t.findUs}</h3>
          <ul className="mt-4 space-y-3 text-sm text-ink-soft">
            <li>
              <a href={MAPS_PLACE_URL} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2.5 hover:text-brand">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {SITE.street}, {SITE.city}
                </span>
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <ClockIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {copy.home.hoursDays[0]}: <span dir="ltr">{SITE.hours[0].time}</span>
                <br />
                {copy.home.hoursDays[1]}: <span dir="ltr">{SITE.hours[1].time}</span>
              </span>
            </li>
            <li>
              <a href={`tel:${SITE.phoneHref}`} className="flex items-center gap-2.5 hover:text-brand">
                <PhoneIcon className="h-4 w-4 shrink-0" />
                <span dir="ltr">{SITE.phone}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} className="flex items-center gap-2.5 break-all hover:text-brand">
                <MailIcon className="h-4 w-4 shrink-0" />
                {SITE.email}
              </a>
            </li>
          </ul>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-wa px-4 py-2 text-sm font-bold text-[#04310f] hover:bg-wa-dark"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            {copy.footer.chatWhatsapp}
          </a>
        </div>
      </div>

      {/* More from us */}
      <div className="border-y border-rule bg-surface">
        <div className="container-page grid gap-6 py-6 lg:grid-cols-[0.8fr_1fr_1fr_1fr] lg:items-start">
          <p className="text-lg text-ink">{t.moreTitle}</p>
          {t.moreItems.map((item, index) => {
            const href = moreHrefs[index] ?? `${base}/`;
            const external = href.startsWith("http");
            return (
              <div key={item.title}>
                <p className="text-sm font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {item.body}{" "}
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="inline-flex items-center gap-0.5 font-bold text-brand hover:underline"
                  >
                    {item.cta}
                    <ChevronRightIcon className="h-4 w-4 rtl:-scale-x-100" />
                  </a>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="container-page flex flex-col items-center gap-4 py-6 text-center sm:flex-row sm:justify-between sm:text-start">
        <div>
          <Image src="/logo-wordmark.png" alt="Swiss Technology" width={725} height={220} sizes="130px" className="mx-auto h-9 w-auto sm:mx-0" />
          <p className="mt-1 text-xs font-semibold text-ink-soft">{t.footerTagline}</p>
        </div>
        <p className="text-[11px] font-bold uppercase tracking-wide text-ink rtl:tracking-normal">
          {t.copyright.replace("{year}", String(year))}
        </p>
        <p className="flex items-center gap-2 text-xs text-ink-soft">
          <Link prefetch={false} href={`${base}/terms`} className="hover:text-brand">
            {copy.footer.terms}
          </Link>
          <span aria-hidden="true">|</span>
          <Link prefetch={false} href={`${base}/privacy`} className="hover:text-brand">
            {copy.footer.privacy}
          </Link>
        </p>
      </div>
    </footer>
  );
}

/** A footer column: its heading over its links, or on phones a group that opens on tap. */
function FooterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <details className="group border-b border-rule sm:hidden [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-sm font-bold text-ink">
          {title}
          <ChevronRightIcon className="h-4 w-4 rotate-90 text-faint transition-transform group-open:-rotate-90" />
        </summary>
        <div className="pb-4">{children}</div>
      </details>
      <div className="max-sm:hidden">
        <h3 className="text-sm font-bold text-ink">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </>
  );
}
