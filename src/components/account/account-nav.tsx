"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DashboardIcon,
  HeartIcon,
  LockIcon,
  LogOutIcon,
  MapPinIcon,
  PackageIcon,
  SmartphoneIcon,
  UserIcon,
} from "@/components/icons";
import { accountCopy } from "@/i18n/account-copy";
import { useCopy } from "@/i18n/provider";
import { logoutAction } from "@/lib/actions/account";

/** Tabs for the account area: a sidebar on desktop, a scrolling strip on phones. */
export function AccountNav() {
  const copy = useCopy();
  const a = accountCopy(copy.locale);
  const pathname = usePathname();
  const root = `${copy.base}/account`;
  const tabs = [
    { href: root, label: a.overview, icon: DashboardIcon, exact: true },
    { href: `${root}/orders`, label: a.orders, icon: PackageIcon },
    { href: `${root}/devices`, label: a.devices, icon: SmartphoneIcon },
    { href: `${root}/wishlist`, label: a.wishlist, icon: HeartIcon },
    { href: `${root}/addresses`, label: a.addresses, icon: MapPinIcon },
    { href: `${root}/profile`, label: a.profile, icon: UserIcon },
    { href: `${root}/security`, label: a.security, icon: LockIcon },
  ];

  return (
    <nav aria-label={a.myAccount} className="no-scrollbar -mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
        {tabs.map((tab) => {
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition lg:rounded-lg lg:px-3 lg:py-2.5 ${
                  active
                    ? "bg-brand text-white shadow-sm"
                    : "bg-surface text-ink ring-1 ring-line hover:text-brand lg:bg-transparent lg:ring-0 lg:hover:bg-surface"
                }`}
              >
                <tab.icon className="h-[18px] w-[18px]" />
                {tab.label}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0 lg:mt-2 lg:border-t lg:border-line lg:pt-2">
          <form action={logoutAction}>
            <input type="hidden" name="locale" value={copy.locale} />
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-full bg-surface px-4 py-2 text-sm font-semibold text-muted ring-1 ring-line transition hover:text-brand lg:rounded-lg lg:bg-transparent lg:px-3 lg:py-2.5 lg:ring-0 lg:hover:bg-surface"
            >
              <LogOutIcon className="h-[18px] w-[18px] rtl:-scale-x-100" />
              {a.signOut}
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
