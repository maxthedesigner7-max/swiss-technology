"use client";

import Image from "@/components/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCategoryLabel } from "@/components/categories-provider";
import {
  BoxesIcon,
  CartIcon,
  categoryIcon,
  ChevronRightIcon,
  CloseIcon,
  FlameIcon,
  HeadsetIcon,
  HeartIcon,
  InfoIcon,
  MapPinIcon,
  MenuIcon,
  MessageIcon,
  PackageIcon,
  PhoneIcon,
  SparkleIcon,
  TruckIcon,
  UserIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { useAccount } from "@/components/account/account-provider";
import { accountCopy, fillCopy } from "@/i18n/account-copy";
import { useCategories } from "@/components/categories-provider";
import { HeaderSearch } from "@/components/store/header-search";
import { MegaMenu } from "@/components/store/mega-menu";
import { MAPS_PLACE_URL, otherLanguagePath, SITE, whatsappLink } from "@/lib/site";
import type { MenuCategory } from "@/lib/store-menu";
import { useCart } from "@/lib/use-cart";
import { useWishlist } from "@/lib/use-wishlist";
import { useCopy } from "@/i18n/provider";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/**
 * The storefront's top, laid out like a big electronics retailer:
 *  1. a sticky brand-coloured bar — logo, a large search with instant
 *     results, language, order tracking, wishlist and cart;
 *  2. a white category strip — "Shop by Category" mega menu, quick links and
 *     the store location (desktop);
 *  3. a slim notice under it.
 * Phones get the bar with a menu button that opens a side drawer, and the
 * search on its own full-width row under the logo (the header is 100px tall
 * there; header-search.tsx places its suggestions to match).
 */
export function SiteHeader({ menu }: { menu: MenuCategory[] }) {
  const pathname = usePathname();
  const copy = useCopy();
  const t = copy.store;
  const base = copy.base;
  const categoryLabel = useCategoryLabel();
  const categories = useCategories();
  const englishName = (key: string) => categories.find((category) => category.key === key)?.name ?? "";
  // Tie the drawer to the route it was opened on, so navigating closes it.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === pathname;
  const { count, ready } = useWishlist();
  const account = useAccount();
  const a = accountCopy(copy.locale);
  const accountHref = account ? `${base}/account` : `${base}/account/login`;
  const { count: cartCount, ready: cartReady } = useCart();
  const [scrolled, setScrolled] = useState(false);

  // A soft shadow under the bar once the page has moved.
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  // No page scrolling behind the open drawer.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const quickLinks = [
    { href: `${base}/shop?deals=1&sort=discount`, label: t.deals, icon: FlameIcon, hot: true },
    { href: `${base}/shop`, label: t.newArrivals, icon: SparkleIcon },
    { href: `${base}/bulk-orders`, label: t.bulkOrders, icon: BoxesIcon },
    { href: `${base}/track`, label: copy.nav.track, icon: TruckIcon },
    { href: `${base}/about`, label: copy.nav.about, icon: InfoIcon },
    { href: `${base}/contact`, label: copy.nav.contact, icon: HeadsetIcon },
  ];

  const badge = "absolute -end-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-brand ring-2 ring-bar";

  return (
    <>
      <header className="sticky top-0 z-50 print:hidden" style={{ viewTransitionName: "site-header" }}>
        <div
          className={`relative z-10 bg-bar text-bar-ink transition-shadow duration-300 ${
            scrolled ? "shadow-[0_6px_24px_-8px_rgba(80,0,0,0.45)]" : ""
          }`}
        >
          <div className="container-page flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pb-2 pt-1.5 sm:h-14 sm:flex-nowrap sm:gap-4 sm:py-0 lg:h-[70px] lg:gap-8">
            <button
              type="button"
              onClick={() => setOpenFor(pathname)}
              className="-ms-1.5 grid h-10 w-10 shrink-0 place-items-center rounded-md hover:bg-white/10 lg:hidden"
              aria-label={copy.header.openMenu}
              aria-expanded={open}
            >
              <MenuIcon />
            </button>

            <Link prefetch={false} href={`${base}/`} className="shrink-0" aria-label={copy.header.homeLabel}>
              <Image
                src="/logo-wordmark-white.png"
                alt="Swiss Technology"
                width={684}
                height={180}
                sizes="(max-width: 1024px) 100px, 150px"
                priority
                className="h-7 w-auto sm:h-8 lg:h-10"
              />
            </Link>

            <HeaderSearch menu={menu} className="order-last w-full sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 lg:max-w-[680px]" />

            <div className="ms-auto flex shrink-0 items-center gap-1 sm:ms-0 sm:gap-2 lg:ms-auto lg:gap-6">
              <Link prefetch={false}
                href={otherLanguagePath(pathname, copy.locale)}
                hrefLang={copy.locale === "ar" ? "en" : "ar"}
                className="hidden items-center gap-1.5 text-sm font-bold hover:underline lg:flex"
              >
                {copy.otherLanguageName}
              </Link>

              <Link prefetch={false}
                href={`${base}/track`}
                className="hidden items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] hover:underline lg:flex rtl:tracking-normal"
              >
                <PackageIcon className="h-6 w-6" />
                {copy.nav.track}
              </Link>

              <Link prefetch={false}
                href={accountHref}
                className="flex h-10 items-center gap-2 rounded-md px-1.5 hover:bg-white/10 lg:px-0 lg:hover:bg-transparent"
              >
                <UserIcon className="h-6 w-6" />
                {/* Below xl only the icon shows, so it carries the name; from xl the visible two lines are the name. */}
                <span className="sr-only xl:hidden">{account ? a.myAccount : a.signIn}</span>
                <span className="hidden flex-col leading-tight xl:flex">
                  <span className="max-w-[9rem] truncate text-xs font-medium">
                    {account ? fillCopy(a.hello, { name: account.firstName }) : a.helloGuest}
                  </span>
                  <span className="text-sm font-bold">{account ? a.myAccount : a.signIn}</span>
                </span>
              </Link>

              <Link prefetch={false}
                href={`${base}/wishlist`}
                className="relative hidden h-10 w-10 place-items-center rounded-md hover:bg-white/10 sm:grid"
                aria-label={copy.header.wishlistLabel}
              >
                <HeartIcon className="h-6 w-6" />
                {ready && count > 0 && (
                  <span key={count} className={`${badge} anim-bump`}>
                    {count}
                  </span>
                )}
              </Link>

              <Link prefetch={false}
                href={`${base}/cart`}
                className="relative grid h-10 w-10 place-items-center rounded-md hover:bg-white/10"
                aria-label={copy.header.cartLabel}
              >
                <CartIcon className="h-6 w-6" />
                {cartReady && cartCount > 0 && (
                  <span key={cartCount} className={`${badge} anim-bump`}>
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Desktop category strip. */}
      <nav className="relative z-40 hidden border-b border-rule bg-strip print:hidden lg:block" aria-label={t.categories}>
        <div className="container-page flex h-[42px] items-center">
          <MegaMenu menu={menu} />
          <ul className="flex items-center gap-6 ps-6 xl:gap-7">
            {quickLinks.map((link) => (
              <li key={link.href}>
                <Link prefetch={false}
                  href={link.href}
                  className={`group link-grow inline-flex items-center gap-1.5 pb-1 pt-1.5 text-[13px] font-semibold uppercase tracking-wide hover:text-brand rtl:tracking-normal ${
                    link.hot ? "text-brand" : "text-ink"
                  }`}
                >
                  <link.icon className="icon-nudge h-4 w-4" />
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <a
            href={MAPS_PLACE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ms-auto flex items-center gap-2 text-[13px] font-semibold text-ink hover:text-brand"
          >
            <MapPinIcon className="h-[18px] w-[18px]" />
            {t.visitUs} {t.storeShort}
          </a>
        </div>
      </nav>

      <NoticeBar />

      {/* Phone drawer */}
      {open && (
        <div className="fixed inset-0 z-[60] print:hidden lg:hidden">
          <div className="anim-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => setOpenFor(null)} aria-hidden="true" />
          <aside
            className="anim-drawer absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col overflow-y-auto overscroll-contain bg-white shadow-2xl"
            aria-label={t.menu}
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) setOpenFor(null);
            }}
          >
            <div className="flex h-14 shrink-0 items-center justify-between bg-bar px-4 text-bar-ink">
              <Image src="/logo-wordmark-white.png" alt="Swiss Technology" width={684} height={180} sizes="100px" className="h-7 w-auto" />
              <button
                type="button"
                onClick={() => setOpenFor(null)}
                className="grid h-10 w-10 place-items-center rounded-md hover:bg-white/10"
                aria-label={copy.header.closeMenu}
              >
                <CloseIcon />
              </button>
            </div>

            <Link prefetch={false}
              href={accountHref}
              className="flex items-center gap-3 border-b border-rule bg-surface px-4 py-3.5 text-sm font-semibold text-ink"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-brand ring-1 ring-line">
                <UserIcon className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-muted">
                  {account ? fillCopy(a.hello, { name: account.firstName }) : a.helloGuest}
                </span>
                <span className="block">{account ? a.myAccount : `${a.signIn} · ${a.createAccount}`}</span>
              </span>
              <ChevronRightIcon className="h-4 w-4 text-faint rtl:-scale-x-100" />
            </Link>

            <Link prefetch={false}
              href={otherLanguagePath(pathname, copy.locale)}
              hrefLang={copy.locale === "ar" ? "en" : "ar"}
              className="flex items-center justify-between border-b border-rule px-4 py-3 text-sm font-semibold text-ink"
            >
              {copy.otherLanguageName}
              <ChevronRightIcon className="h-4 w-4 text-faint rtl:-scale-x-100" />
            </Link>

            <p className="bg-surface px-4 pb-2 pt-4 text-xs font-bold uppercase tracking-[0.14em] text-faint rtl:tracking-normal">
              {t.shopByCategory}
            </p>
            <ul className="border-b border-rule">
              {menu
                .filter((category) => category.count > 0)
                .map((category) => (
                  <li key={category.key} className="border-t border-line first:border-t-0">
                    <details className="group [&_summary::-webkit-details-marker]:hidden">
                      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm font-semibold text-ink">
                        <span className="flex items-center gap-3">
                          {(() => {
                            const Icon = categoryIcon(category.key, englishName(category.key));
                            return (
                              <span className="icon-tile h-9 w-9">
                                <Icon className="h-[18px] w-[18px]" />
                              </span>
                            );
                          })()}
                          <span>
                            {categoryLabel(category.key)} <span className="text-xs font-normal text-faint">({category.count})</span>
                          </span>
                        </span>
                        <ChevronRightIcon className="h-4 w-4 rotate-90 text-faint transition-transform group-open:-rotate-90" />
                      </summary>
                      <ul className="anim-fade bg-surface/60 px-4 pb-3">
                        <li>
                          <Link prefetch={false} href={`${base}/shop?category=${category.key}`} className="block py-2 text-sm font-semibold text-brand">
                            {fill(t.shopAllIn, { category: categoryLabel(category.key) })}
                          </Link>
                        </li>
                        {category.brands.slice(0, 8).map((brand) => (
                          <li key={brand.name}>
                            <Link prefetch={false}
                              href={`${base}/shop?category=${category.key}&brand=${encodeURIComponent(brand.name)}`}
                              className="block py-1.5 text-sm text-ink-soft"
                            >
                              {brand.name} <span className="text-xs text-faint">({brand.count})</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
            </ul>

            <ul className="py-2">
              {[
                ...quickLinks,
                { href: `${base}/wishlist`, label: copy.nav.wishlist, icon: HeartIcon, hot: false },
                { href: `${base}/faq`, label: copy.footer.faq, icon: MessageIcon, hot: false },
              ].map(
                (link) => (
                  <li key={link.href}>
                    <Link prefetch={false} href={link.href} className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-ink">
                      <link.icon className={`h-[18px] w-[18px] ${link.hot ? "text-brand" : "text-ink-soft"}`} />
                      {link.label}
                      {link.href.endsWith("/wishlist") && ready && count > 0 ? ` (${count})` : ""}
                    </Link>
                  </li>
                ),
              )}
              <li>
                <a
                  href={MAPS_PLACE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-ink"
                >
                  <MapPinIcon className="h-[18px] w-[18px] text-ink-soft" />
                  {copy.home.visitTitle}
                  <span className="text-xs text-faint">· {t.storeShort}</span>
                </a>
              </li>
            </ul>

            <div className="mt-auto grid gap-2 border-t border-rule p-4">
              <a href={`tel:${SITE.phoneHref}`} className="btn btn-outline w-full">
                <PhoneIcon className="h-4 w-4" /> <span dir="ltr">{SITE.phone}</span>
              </a>
              <a
                href={whatsappLink("Hi Swiss Technology, I have a question about a device.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp w-full"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" /> {copy.header.chatWhatsapp}
              </a>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

/** The slim promise strip under the header: one short line on phones, the key term in a dashed chip on larger screens. */
function NoticeBar() {
  const t = useCopy().store;
  return (
    <aside aria-label={t.noticeLabel} className="container-page pt-2 print:hidden">
      <p className="rounded-md bg-notice px-3 py-1.5 text-center text-xs font-semibold leading-snug text-ink sm:hidden">{t.noticeShort}</p>
      <p className="hidden rounded-md bg-notice px-3 py-2 text-center text-[13px] leading-relaxed text-ink sm:block sm:text-[15px]">
        <span aria-hidden="true">👋 </span>
        {t.noticeStart}{" "}
        <span className="mx-0.5 inline-block rounded border border-dashed border-notice-ink px-1.5 font-bold text-notice-ink">
          {t.noticeChip}
        </span>{" "}
        {t.noticeEnd}
      </p>
    </aside>
  );
}
