"use client";
import { categoryHref } from "@/lib/category-list";

import Image from "@/components/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { useCategories, useCategoryLabel } from "@/components/categories-provider";
import { categoryIcon, ChevronRightIcon, GridIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";
import type { MenuCategory } from "@/lib/store-menu";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

const OPEN_DELAY = 120;
const CLOSE_DELAY = 180;

/**
 * "Shop by Category" in the header's category strip: a full-width panel with
 * the categories down the side and, for the one under the pointer, its
 * brands, conditions and price ranges plus a top pick. Opens on hover (with
 * a short delay so passing over it doesn't flash it open), on click and from
 * the keyboard; closes on Escape, on leaving it, and on navigation.
 */
export function MegaMenu({ menu }: { menu: MenuCategory[] }) {
  const copy = useCopy();
  const t = copy.store;
  const base = copy.base;
  const pathname = usePathname();
  const categoryLabel = useCategoryLabel();
  const allCategories = useCategories();
  const englishName = (key: string) => allCategories.find((category) => category.key === key)?.name ?? "";
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === pathname;
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const categories = menu.filter((category) => category.count > 0);
  const active = categories.find((category) => category.key === activeKey) ?? categories[0];

  const schedule = (next: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpenFor(next ? pathname : null), next ? OPEN_DELAY : CLOSE_DELAY);
  };
  const shut = () => {
    window.clearTimeout(timer.current);
    setOpenFor(null);
  };

  if (categories.length === 0) return null;
  const catHref = (key: string, extra = "") => extra ? `${base}/shop?category=${encodeURIComponent(key)}${extra}` : categoryHref(base, key);
  const pick = active?.picks[0];

  return (
    <div
      className="h-full"
      onMouseEnter={() => schedule(true)}
      onMouseLeave={() => schedule(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") shut();
      }}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a")) shut();
      }}
    >
      <button
        type="button"
        onClick={() => {
          window.clearTimeout(timer.current);
          setOpenFor(open ? null : pathname);
        }}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex h-full w-[210px] items-center justify-between gap-3 border-e border-rule pe-4 text-sm font-semibold text-ink"
      >
        {t.shopByCategory}
        <ChevronRightIcon className={`h-4 w-4 transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>

      {open && active && (
        <div className="anim-drop absolute inset-x-0 top-full z-40 border-y border-rule bg-white shadow-[0_24px_40px_-24px_rgba(0,0,0,0.35)]">
          <div className="container-page grid max-h-[75vh] min-h-[360px] grid-cols-[230px_1fr_250px] overflow-y-auto">
            <ul className="border-e border-rule py-5 pe-4">
              {/* Above the categories: one place to see them all. */}
              <li className="mb-1.5 border-b border-rule pb-1.5">
                <Link prefetch={false} href={`${base}/categories`} className="flex items-center justify-between gap-2 rounded-md py-2.5 text-sm font-bold text-brand hover:underline">
                  <span className="flex items-center gap-2.5">
                    <span className="icon-tile icon-tile-fill h-8 w-8">
                      <GridIcon className="h-4 w-4" />
                    </span>
                    <span>{t.viewAllCategories}</span>
                  </span>
                  <ChevronRightIcon className="h-4 w-4 rtl:-scale-x-100" />
                </Link>
              </li>
              {categories.map((category) => {
                const on = category.key === active.key;
                const Icon = categoryIcon(category.key, englishName(category.key), category.icon);
                const badge = copy.locale === "ar" ? category.badgeAr || category.badge : category.badge;
                return (
                  <li key={category.key}>
                    <Link prefetch={false}
                      href={catHref(category.key)}
                      onMouseEnter={() => setActiveKey(category.key)}
                      onFocus={() => setActiveKey(category.key)}
                      className={`flex items-center justify-between gap-2 rounded-md py-2.5 text-[13px] font-semibold uppercase tracking-wide transition-[padding,background-color,color] duration-200 rtl:tracking-normal ${
                        on ? "bg-brand/5 ps-2 text-brand" : "text-ink hover:text-brand"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="icon-tile icon-tile-fill h-8 w-8 shrink-0" aria-current={on}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className={`truncate ${on ? "underline decoration-2 underline-offset-[6px]" : ""}`}>{categoryLabel(category.key)}</span>
                        {badge && (
                          <span className="shrink-0 rounded-full bg-brand/10 px-1.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-brand">
                            {badge}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-xs font-medium text-faint">{category.count}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div key={active.key} className="anim-fade px-7 py-5">
              <Link prefetch={false}
                href={catHref(active.key)}
                className="group inline-flex items-center gap-1 text-[15px] font-bold text-ink hover:text-brand"
              >
                {fill(t.shopAllIn, { category: categoryLabel(active.key) })}
                <span className="font-normal text-faint">({active.count})</span>
                <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
              </Link>
              <div className="mt-5 grid grid-cols-3 gap-6">
                <MenuColumn title={t.menuBrands}>
                  {active.brands.slice(0, 10).map((brand) => (
                    <MenuLink key={brand.name} href={catHref(active.key, `&brand=${encodeURIComponent(brand.name)}`)} count={brand.count}>
                      {brand.name}
                    </MenuLink>
                  ))}
                </MenuColumn>
                <MenuColumn title={t.menuCondition}>
                  {active.conditions.map((entry) => (
                    <MenuLink
                      key={entry.condition}
                      href={catHref(active.key, `&condition=${encodeURIComponent(entry.condition)}`)}
                      count={entry.count}
                    >
                      {(copy.conditions as Record<string, string>)[entry.condition] ?? entry.condition}
                    </MenuLink>
                  ))}
                </MenuColumn>
                <MenuColumn title={t.menuPrice}>
                  {active.bands.map((band) => (
                    <MenuLink key={band.key} href={catHref(active.key, `&price=${band.key}`)} count={band.count}>
                      {copy.shop.priceBands[band.key]}
                    </MenuLink>
                  ))}
                </MenuColumn>
              </div>
            </div>

            <div key={`pick-${active.key}`} className="anim-fade border-s border-rule py-5 ps-6">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-ink rtl:tracking-normal">{t.menuTopPick}</p>
              {pick ? (
                <Link prefetch={false} href={`${base}/products/${pick.slug}`} className="group mt-3 block">
                  <span className="relative block aspect-square overflow-hidden rounded-md bg-surface">
                    {pick.image && (
                      <Image
                        src={pick.image}
                        alt={pick.name}
                        fill
                        sizes="220px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </span>
                  <span className="mt-2 line-clamp-2 text-sm text-ink group-hover:text-brand" dir="auto">
                    {pick.name}
                  </span>
                  <span className="mt-1 flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-ink">{formatAED(pick.price)}</span>
                    {pick.oldPrice && pick.oldPrice > pick.price && (
                      <span className="text-xs text-faint line-through">{formatAED(pick.oldPrice)}</span>
                    )}
                  </span>
                </Link>
              ) : (
                <p className="mt-3 text-sm text-muted">{t.menuEmpty}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] font-bold uppercase tracking-wide text-ink rtl:tracking-normal">{title}</p>
      <ul className="mt-2">{children}</ul>
    </div>
  );
}

function MenuLink({ href, count, children }: { href: string; count: number; children: React.ReactNode }) {
  return (
    <li>
      <Link prefetch={false} href={href} className="flex items-baseline gap-1.5 py-1 text-sm text-ink-soft hover:text-brand">
        {children}
        <span className="text-xs text-faint">({count})</span>
      </Link>
    </li>
  );
}
