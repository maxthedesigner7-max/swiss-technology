"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  DashboardIcon,
  HeartIcon,
  LockIcon,
  LogOutIcon,
  MapPinIcon,
  PackageIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  UserIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { accountCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import { logoutAction } from "@/lib/actions/account";
import { whatsappLink } from "@/lib/site";

/** Tabs for the account area: a sidebar on desktop, a scrolling strip on phones. */
export function AccountNav() {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const pathname = usePathname();
  const isAr = copy.locale === "ar";
  const root = `${copy.base}/account`;

  // On phones the tabs scroll sideways. While some are out of sight, the strip fades at its far edge to hint at them.
  const strip = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    const update = () => setMore(Math.abs(element.scrollLeft) + element.clientWidth < element.scrollWidth - 4);
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const tabs = [
    { href: root, label: a.overview, icon: DashboardIcon, exact: true },
    { href: `${root}/orders`, label: a.orders, icon: PackageIcon },
    { href: `${root}/devices`, label: a.devices, icon: SmartphoneIcon, tag: isAr ? "الضمان" : "Warranty" },
    { href: `${root}/wishlist`, label: a.wishlist, icon: HeartIcon },
    { href: `${root}/addresses`, label: a.addresses, icon: MapPinIcon },
    { href: `${root}/profile`, label: a.profile, icon: UserIcon },
    { href: `${root}/security`, label: a.security, icon: LockIcon },
  ];

  return (
    <nav
      ref={strip}
      aria-label={a.myAccount}
      className={`no-scrollbar -mx-4 overflow-x-auto px-4 py-1 lg:mx-0 lg:overflow-visible lg:px-0 lg:py-0 ${
        more
          ? "max-lg:[mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)] max-lg:rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-40px),transparent)]"
          : ""
      }`}
    >
      <ul className="flex gap-1.5 sm:gap-2 lg:flex-col lg:gap-1.5">
        {tabs.map((tab) => {
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:px-4 sm:py-2 sm:text-sm lg:rounded-xl lg:px-3.5 lg:py-2.5 ${
                  active
                    ? "bg-brand text-white shadow-md shadow-brand/20 ring-1 ring-brand"
                    : "bg-surface text-ink ring-1 ring-line hover:text-brand lg:bg-transparent lg:ring-0 lg:hover:bg-surface/80"
                }`}
              >
                <span className="flex items-center gap-2 sm:gap-2.5">
                  <tab.icon className={`h-4 w-4 sm:h-[18px] sm:w-[18px] ${active ? "text-white" : "text-brand"}`} />
                  {tab.label}
                </span>
                {tab.tag && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold sm:px-2 sm:text-[11px] ${
                      active ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    }`}
                  >
                    {tab.tag}
                  </span>
                )}
              </Link>
            </li>
          );
        })}

        <li className="shrink-0 lg:mt-2 lg:border-t lg:border-line lg:pt-2">
          <form action={logoutAction}>
            <input type="hidden" name="locale" value={copy.locale} />
            <button
              type="submit"
              className="flex w-full items-center gap-2 whitespace-nowrap rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted ring-1 ring-line transition hover:text-brand sm:gap-2.5 sm:px-4 sm:py-2 sm:text-sm lg:rounded-xl lg:bg-transparent lg:px-3.5 lg:py-2.5 lg:ring-0 lg:hover:bg-surface"
            >
              <LogOutIcon className="h-4 w-4 sm:h-[18px] sm:w-[18px] text-faint rtl:-scale-x-100" />
              {a.signOut}
            </button>
          </form>
        </li>
      </ul>

      {/* Desktop Support Card */}
      <div className="mt-6 hidden rounded-2xl border border-rule/80 bg-surface/60 p-4 text-xs lg:block">
        <div className="flex items-center gap-2 font-bold text-ink">
          <ShieldCheckIcon className="h-4 w-4 text-brand" />
          <span>{isAr ? "الضمان والدعم" : "Warranty & support"}</span>
        </div>
        <p className="mt-1 text-xs text-muted leading-relaxed">
          {isAr
            ? "ضمان للعتاد والبرمجيات لمدة تصل إلى 6 أشهر، ومساعدة من فريقنا عبر واتساب."
            : "Up to 6 months of hardware and software warranty, and help from our team on WhatsApp."}
        </p>
        <a
          href={whatsappLink(isAr ? "مرحبًا، أود مساعدة بخصوص حسابي وأجهزتي." : "Hi Swiss Technology, I need help with my account/devices.")}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-center text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
        >
          <WhatsAppIcon className="h-3.5 w-3.5" />
          <span>{a.chatWhatsapp}</span>
        </a>
      </div>
    </nav>
  );
}
