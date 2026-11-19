"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartIcon, GridIcon, HomeIcon, SearchIcon, UserIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { plainPath, showsBottomBar } from "@/lib/chrome";
import { useCart } from "@/lib/use-cart";

const item =
  "relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors active:bg-surface";

/**
 * Phone and tablet bar pinned to the bottom of the screen: Home, Shop, Search,
 * Cart (with its count) and Account, all within thumb reach. Product pages
 * have their own sticky Add to cart bar, and the cart and checkout keep the
 * screen clear (checkout has a sticky Place order bar), so the bar steps aside
 * on those. From the desktop width up it isn't shown (the header carries
 * everything). WhatsApp floats in the corner at every width.
 */
export function BottomBar() {
  const copy = useCopy();
  const pathname = usePathname();
  const { count, ready } = useCart();
  const path = plainPath(pathname);

  if (!showsBottomBar(pathname)) return null;

  const base = copy.base;
  const onShop = path.startsWith("/shop") || path.startsWith("/category");
  const onAccount = path.startsWith("/account");
  const tone = (on: boolean) => (on ? "text-brand" : "text-ink-soft");

  // The header's search box sits at the top of the screen, out of the thumb's reach: this brings it to hand.
  const focusSearch = () => {
    const input = document.querySelector<HTMLInputElement>("header input[type='search']");
    if (!input) return;
    // The header may have tucked its search row away while scrolling; bring it back first (this is the same tap, so the keyboard can open).
    input.closest("header")?.removeAttribute("data-collapsed");
    input.focus();
  };

  return (
    <>
      <nav
        aria-label={copy.store.bottomBarLabel}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_28px_-20px_rgba(0,0,0,0.4)] backdrop-blur print:hidden lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          <li>
            <Link href={`${base}/`} prefetch={false} aria-current={path === "/" ? "page" : undefined} className={`${item} ${tone(path === "/")} w-full`}>
              <HomeIcon className="h-[22px] w-[22px]" />
              {copy.nav.home}
            </Link>
          </li>
          <li>
            <Link href={`${base}/shop`} prefetch={false} aria-current={onShop ? "page" : undefined} className={`${item} ${tone(onShop)} w-full`}>
              <GridIcon className="h-[22px] w-[22px]" />
              {copy.nav.shop}
            </Link>
          </li>
          <li>
            <button type="button" onClick={focusSearch} className={`${item} ${tone(false)} w-full`}>
              <SearchIcon className="h-[22px] w-[22px]" />
              {copy.shop.search}
            </button>
          </li>
          <li>
            <Link href={`${base}/cart`} prefetch={false} aria-current={path === "/cart" ? "page" : undefined} className={`${item} ${tone(path === "/cart")} w-full`}>
              <span className="relative">
                <CartIcon className="h-[22px] w-[22px]" />
                {ready && count > 0 && (
                  <span className="absolute -end-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold leading-none text-white">
                    {count}
                  </span>
                )}
              </span>
              {copy.nav.cart}
            </Link>
          </li>
          <li>
            <Link
              href={`${base}/account`}
              prefetch={false}
              aria-current={onAccount ? "page" : undefined}
              className={`${item} ${tone(onAccount)} w-full`}
            >
              <UserIcon className="h-[22px] w-[22px]" />
              {copy.locale === "ar" ? "حسابي" : "Account"}
            </Link>
          </li>
        </ul>
      </nav>
      {/* Keeps the last lines of the page clear of the bar. */}
      <div aria-hidden="true" className="h-[calc(3.5rem+env(safe-area-inset-bottom))] print:hidden lg:hidden" />
    </>
  );
}
