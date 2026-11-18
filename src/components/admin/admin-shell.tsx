"use client";

import Image from "@/components/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BagIcon,
  EyeIcon,
  GridIcon,
  BoxesIcon,
  ClipboardIcon,
  CloseIcon,
  DashboardIcon,
  ExternalLinkIcon,
  LogOutIcon,
  MenuIcon,
  MessageIcon,
  PackageIcon,
  SearchIcon,
  ImageIcon,
  SparkleIcon,
  StoreIcon,
  TagIcon,
  TrendingUpIcon,
  TruckIcon,
  UsersIcon,
} from "@/components/icons";
import { logoutAction } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/auth";
import { ROLE_LABELS, type AdminModule } from "@/lib/roles";
import { AdminNotifications, type AdminNotification } from "@/components/admin/admin-notifications";
import { CommandPalette, type PaletteLink } from "@/components/admin/command-palette";
import { initials } from "@/components/admin/ui-kit";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  also?: string[];
  module: AdminModule;
};

/** The menu, grouped the way the shop runs: overview, selling, stock, buying, admin. */
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: DashboardIcon, exact: true, module: "dashboard" },
      { href: "/admin/reports", label: "Reports", icon: TrendingUpIcon, module: "reports" },
      { href: "/admin/visitors", label: "Visitors", icon: EyeIcon, module: "reports" },
      { href: "/admin/activity", label: "Activity", icon: SparkleIcon, module: "activity" },
    ],
  },
  {
    label: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: PackageIcon, module: "orders" },
      { href: "/admin/customers", label: "Customers", icon: UsersIcon, module: "customers" },
      { href: "/admin/messages", label: "Messages", icon: MessageIcon, module: "messages" },
      { href: "/admin/discounts", label: "Discounts", icon: TagIcon, module: "discounts" },
      { href: "/admin/banners", label: "Home banners", icon: ImageIcon, module: "discounts" },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: BagIcon, module: "products" },
      { href: "/admin/categories", label: "Categories", icon: GridIcon, module: "products" },
      { href: "/admin/inventory", label: "Inventory", icon: BoxesIcon, module: "inventory" },
      { href: "/admin/serials", label: "Serials", icon: ClipboardIcon, module: "serials" },
    ],
  },
  {
    label: "Purchasing",
    items: [
      { href: "/admin/purchase-orders", label: "Purchasing", icon: TruckIcon, also: ["/admin/suppliers"], module: "purchasing" },
    ],
  },
  {
    label: "Admin",
    items: [
      { href: "/admin/settings", label: "Settings", icon: StoreIcon, module: "settings" },
      { href: "/admin/staff", label: "Staff", icon: UsersIcon, module: "staff" },
    ],
  },
];

export function AdminShell({
  user,
  notifications,
  badges,
  children,
}: {
  user: SessionUser;
  notifications: AdminNotification[];
  /** Live counts shown beside menu items, keyed by module (pending orders, unread messages). */
  badges: Partial<Record<AdminModule, number>>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => user.permissions.includes(item.module)),
  })).filter((group) => group.items.length > 0);

  const isActive = (item: NavItem) =>
    item.exact
      ? pathname === item.href
      : pathname.startsWith(item.href) || (item.also ?? []).some((prefix) => pathname.startsWith(prefix));

  const paletteLinks: PaletteLink[] = groups.flatMap((group) =>
    group.items.map((item) => ({ href: item.href, label: item.label, group: group.label })),
  );

  // Close the phone drawer with Escape, like any other overlay.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const nav = (
    <nav className="flex flex-col p-3" aria-label="Admin">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-white/35 first:pt-1">
            {group.label}
          </p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = isActive(item);
              const count = badges[item.module] ?? 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-brand text-white shadow-[0_10px_24px_-12px_rgba(241,14,14,0.9)]"
                      : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <item.icon className={`h-[18px] w-[18px] ${active ? "" : "text-white/45 group-hover:text-white/80"}`} />
                  {item.label}
                  {count > 0 && (
                    <span
                      className={`ms-auto min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-5 ${
                        active ? "bg-white/20 text-white" : "bg-brand text-white"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const logo = (
    <Link href="/admin" className="flex items-center gap-3 px-5 py-4">
      <span className="rounded-lg bg-white px-2.5 py-1.5">
        <Image src="/logo-wordmark.png" alt="Swiss Technology" width={79} height={24} className="h-6 w-auto" />
      </span>
      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Admin</span>
    </Link>
  );

  const storefront = (
    <Link
      href="/"
      target="_blank"
      className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white"
    >
      <ExternalLinkIcon className="h-[18px] w-[18px] text-white/40" />
      View storefront
    </Link>
  );

  return (
    <div className="min-h-screen bg-surface">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-brand-ink lg:flex print:hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(120%_80%_at_0%_0%,rgba(241,14,14,0.22),transparent_70%)]" />
        <div className="relative shrink-0 border-b border-white/[0.06]">{logo}</div>
        {/* The menu scrolls on short screens; the storefront link stays put below it. */}
        <div className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto">{nav}</div>
        <div className="relative shrink-0 border-t border-white/[0.06] p-3">{storefront}</div>
      </aside>

      {/* Phone drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-brand-ink">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] pe-3">
              {logo}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-lg text-white/70 hover:bg-white/10"
                aria-label="Close admin menu"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{nav}</div>
            <div className="shrink-0 border-t border-white/[0.06] p-3">{storefront}</div>
          </div>
        </div>
      )}

      <div className="lg:pl-64 print:pl-0">
        {/* Top bar: search, notifications and the account menu, on every screen size */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-white/90 px-3 backdrop-blur sm:px-6 lg:px-8 print:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-line lg:hidden"
            aria-label="Open admin menu"
          >
            <MenuIcon />
          </button>
          <Link href="/admin" className="lg:hidden">
            <Image src="/logo-wordmark.png" alt="Swiss Technology" width={79} height={24} className="h-6 w-auto" />
          </Link>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="ms-auto flex h-9 items-center gap-2 rounded-lg border border-line bg-surface/60 px-3 text-sm text-muted transition hover:border-faint hover:text-ink sm:ms-0 sm:w-full sm:max-w-md"
            aria-label="Search the admin"
          >
            <SearchIcon className="h-4 w-4 shrink-0" />
            <span className="hidden truncate sm:inline">Search orders, products, customers…</span>
            <kbd className="ms-auto hidden rounded border border-line bg-white px-1.5 font-sans text-[10px] font-semibold text-faint sm:inline">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-2 sm:ms-auto">
            <AdminNotifications items={notifications} />
            <AccountMenu user={user} />
          </div>
        </header>

        <main id="admin-main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} links={paletteLinks} />
    </div>
  );
}

/** Avatar button with the signed-in account, a storefront link and Sign out. */
function AccountMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full p-0.5 pe-2 transition hover:bg-surface"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-xs font-bold text-white">
          {initials(user.name)}
        </span>
        <span className="hidden text-start leading-tight md:block">
          <span className="block max-w-32 truncate text-xs font-semibold text-ink">{user.name}</span>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand">{ROLE_LABELS[user.role]}</span>
        </span>
      </button>

      {open && (
        <div role="menu" className="absolute end-0 top-11 z-50 w-64 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-xs text-faint">{user.email}</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-brand">{ROLE_LABELS[user.role]}</p>
          </div>
          <Link
            href="/"
            target="_blank"
            role="menuitem"
            className="flex items-center gap-2 px-4 py-2.5 text-sm text-ink-soft transition hover:bg-surface"
          >
            <ExternalLinkIcon className="h-4 w-4 text-muted" />
            View storefront
          </Link>
          <form action={logoutAction} className="border-t border-line">
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <LogOutIcon className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
