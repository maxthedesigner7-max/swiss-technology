"use client";

import Image from "@/components/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  CartIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StarIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { otherLanguagePath, SITE, whatsappLink } from "@/lib/site";
import { useCart } from "@/lib/use-cart";
import { useWishlist } from "@/lib/use-wishlist";
import { useCopy } from "@/i18n/provider";

export function SiteHeader({ inStock }: { inStock: number }) {
  const pathname = usePathname();
  const copy = useCopy();
  // Tie the drawer to the route it was opened on, so navigating closes it
  // without a state-setting effect.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === pathname;
  const { count, ready } = useWishlist();
  const { count: cartCount, ready: cartReady } = useCart();

  const isActive = (href: string) =>
    href === `${base}/` ? pathname === `${base}/` : pathname.startsWith(href);

  const base = copy.base;
  const NAV = [
    { href: `${base}/`, label: copy.nav.home },
    { href: `${base}/shop`, label: copy.nav.shop },
    { href: `${base}/about`, label: copy.nav.about },
    { href: `${base}/contact`, label: copy.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-50 print:hidden border-b border-line bg-white/95 shadow-[0_10px_30px_-24px_rgba(17,18,20,0.35)] backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <div className="h-0.5 bg-gradient-to-r from-brand via-orange-500 to-brand" aria-hidden="true" />
      <div className="container-page">
        <div className="flex h-[72px] items-center justify-between gap-3">
          <Link href={`${base}/`} className="flex shrink-0 items-center gap-3" aria-label={copy.header.homeLabel}>
            <Image
              src="/logo-wordmark.png"
              alt="Swiss Technology"
              width={725}
              height={220}
              // Shown about 120px wide; without this the browser picks a 1920px-wide copy.
              sizes="120px"
              priority
              className="h-8 w-auto sm:h-9"
            />
            <span className="hidden border-l border-line pl-3 text-[10px] font-semibold uppercase leading-tight tracking-[0.18em] text-faint sm:block">
              {copy.header.certifiedTop}
              <br />
              {copy.header.certifiedBottom}
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition hover:bg-surface hover:text-brand ${
                  isActive(item.href)
                    ? "text-brand after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-brand"
                    : "text-ink-soft"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href={otherLanguagePath(pathname, copy.locale)}
              className="grid min-h-10 place-items-center rounded-lg border border-line px-3 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand"
              hrefLang={copy.locale === "ar" ? "en" : "ar"}
            >
              {copy.otherLanguageName}
            </Link>

            <Link
              href={`${base}/wishlist`}
              className="relative hidden h-9 w-9 place-items-center rounded-full text-ink-soft transition hover:bg-surface hover:text-brand sm:grid"
              aria-label={copy.header.wishlistLabel}
            >
              <HeartIcon className="h-5 w-5" />
              {ready && count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </Link>

            <Link
              href={`${base}/cart`}
              className="relative grid h-9 w-9 place-items-center rounded-full text-ink-soft transition hover:bg-surface hover:text-brand"
              aria-label={copy.header.cartLabel}
            >
              <CartIcon className="h-5 w-5" />
              {cartReady && cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            <a
              href={`tel:${SITE.phoneHref}`}
              className="hidden items-center gap-2 text-sm font-medium text-ink-soft transition hover:text-brand xl:flex"
            >
              <PhoneIcon className="h-4 w-4" />
              {SITE.phone}
            </a>

            <a
              href={whatsappLink("Hi Swiss Technology, I have a question about a device.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp hidden sm:inline-flex"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              {copy.header.whatsappUs}
            </a>

            <button
              type="button"
              onClick={() => setOpenFor(open ? null : pathname)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink lg:hidden"
              aria-label={open ? copy.header.closeMenu : copy.header.openMenu}
              aria-expanded={open}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </div>

      {/* Trust strip */}
      <div className="border-t border-line bg-gradient-to-r from-white via-surface to-white">
        <div className="container-page flex items-center gap-5 overflow-x-auto py-2 text-[11px] font-medium text-muted no-scrollbar sm:gap-7 sm:text-xs">
          <span className="flex shrink-0 items-center gap-1.5">
            <StarIcon className="h-3.5 w-3.5 text-brand" />
            <span className="font-semibold text-ink">4.9</span> {copy.header.averageRating}
          </span>
          {inStock > 0 && (
            <>
              <span className="h-3 w-px shrink-0 bg-line" />
              <span className="flex shrink-0 items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="font-semibold text-ink">{inStock}</span> {copy.header.devicesInStock}
              </span>
            </>
          )}
          <span className="h-3 w-px shrink-0 bg-line" />
          <span className="flex shrink-0 items-center gap-1.5">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-brand" />
            {copy.header.everyDevice}
          </span>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden">
          <div className="fixed inset-0 top-[107px] z-40 bg-black/30 backdrop-blur-[2px]" onClick={() => setOpenFor(null)} aria-hidden="true" />
          <div className="relative z-50 border-b border-line bg-white shadow-xl">
            <nav className="container-page flex flex-col py-3">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-3 text-sm font-medium ${
                    isActive(item.href) ? "bg-brand/5 text-brand" : "text-ink-soft"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <Link href={`${base}/shop`} className="rounded-lg px-3 py-3 text-sm font-medium text-ink-soft">
                {copy.nav.allListings}
              </Link>
              <div className="mt-1 grid grid-cols-2 gap-2 px-1">
                <Link
                  href={`${base}/cart`}
                  className="flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-medium text-ink-soft"
                >
                  <CartIcon className="h-4 w-4" />
                  {copy.nav.cart}
                  {cartReady && cartCount > 0 ? ` (${cartCount})` : ""}
                </Link>
                <Link
                  href={`${base}/wishlist`}
                  className="flex items-center justify-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-medium text-ink-soft"
                >
                  <HeartIcon className="h-4 w-4" />
                  {copy.nav.wishlist}
                  {ready && count > 0 ? ` (${count})` : ""}
                </Link>
              </div>
              <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
                <a href={`tel:${SITE.phoneHref}`} className="btn btn-outline w-full justify-start">
                  <PhoneIcon className="h-4 w-4" /> {SITE.phone}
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
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
