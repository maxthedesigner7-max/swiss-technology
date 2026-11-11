import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { CheckIcon, ChevronRightIcon } from "@/components/icons";
import type { Copy } from "@/i18n/copy";
import {
  COLOR_FAMILIES,
  shopHref,
  toggled,
  type ShopFacets,
  type ShopFilters,
} from "@/lib/shop-filters";
import { formatAED } from "@/lib/format";

/**
 * The shop's filter sections. Each option is a link to the filtered URL, so
 * the panel works before (or without) JavaScript and every view can be shared.
 * Links keep the scroll position, so ticking a box doesn't jump the page.
 */

const GRADE_DOT: Record<string, string> = {
  "Like New": "bg-emerald-500",
  Excellent: "bg-sky-500",
  Good: "bg-amber-500",
  Fair: "bg-orange-500",
};

const VISIBLE_BRANDS = 6;

function fill(template: string, n: string | number): string {
  return template.replace("{n}", String(n));
}

function Section({ title, selected = 0, children }: { title: string; selected?: number; children: ReactNode }) {
  return (
    <details open className="group/section border-b border-line py-4 last:border-b-0 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink">
        <span className="flex items-center gap-2">
          {title}
          {selected > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
              {selected}
            </span>
          )}
        </span>
        <ChevronRightIcon className="h-4 w-4 rotate-90 text-faint transition-transform duration-300 group-open/section:-rotate-90" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

const ROW = "group/row flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition";

/** A tick-box option (several can be on at once). */
function CheckRow({
  href,
  on,
  label,
  count,
  marker,
}: {
  href: string;
  on: boolean;
  label: ReactNode;
  count: number;
  marker?: ReactNode;
}) {
  const body = (
    <>
      <span
        className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-md border transition ${
          on ? "border-brand bg-brand text-white shadow-sm shadow-brand/30" : "border-line bg-white group-hover/row:border-brand/50"
        }`}
      >
        {on && <CheckIcon className="h-3 w-3" />}
      </span>
      {marker}
      <span className={`min-w-0 flex-1 truncate ${on ? "font-semibold text-ink" : "text-ink-soft"}`}>{label}</span>
      <span className="text-xs tabular-nums text-faint">{count}</span>
    </>
  );
  if (!on && count === 0) {
    return (
      <span className={`${ROW} cursor-not-allowed opacity-40`} aria-disabled="true">
        {body}
      </span>
    );
  }
  return (
    <Link href={href} scroll={false} prefetch={false} role="checkbox" aria-checked={on} className={`${ROW} hover:bg-surface`}>
      {body}
    </Link>
  );
}

/** A one-of-many option. */
function RadioRow({ href, on, label, count }: { href: string; on: boolean; label: ReactNode; count?: number }) {
  const body = (
    <>
      <span
        className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition ${
          on ? "border-brand" : "border-line bg-white group-hover/row:border-brand/50"
        }`}
      >
        {on && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
      </span>
      <span className={`min-w-0 flex-1 truncate ${on ? "font-semibold text-ink" : "text-ink-soft"}`}>{label}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-faint">{count}</span>}
    </>
  );
  if (!on && count === 0) {
    return (
      <span className={`${ROW} cursor-not-allowed opacity-40`} aria-disabled="true">
        {body}
      </span>
    );
  }
  return (
    <Link href={href} scroll={false} prefetch={false} role="radio" aria-checked={on} className={`${ROW} hover:bg-surface`}>
      {body}
    </Link>
  );
}

/** An on/off switch. */
function SwitchRow({ href, on, label, count }: { href: string; on: boolean; label: string; count: number }) {
  const body = (
    <>
      <span className={on ? "font-semibold text-ink" : "text-ink-soft"}>
        {label} <span className="text-xs font-normal text-faint">({count})</span>
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-line"}`}>
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-300 ${
            on ? "start-[18px]" : "start-0.5"
          }`}
        />
      </span>
    </>
  );
  const cls = "flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm transition";
  if (!on && count === 0) {
    return (
      <span className={`${cls} cursor-not-allowed opacity-40`} aria-disabled="true">
        {body}
      </span>
    );
  }
  return (
    <Link href={href} scroll={false} prefetch={false} role="switch" aria-checked={on} className={`${cls} hover:bg-surface`}>
      {body}
    </Link>
  );
}

export function FilterPanel({
  copy,
  filters,
  facets,
}: {
  copy: Copy;
  filters: ShopFilters;
  facets: ShopFacets;
}) {
  const base = copy.base;
  const t = copy.shop;
  const href = (patch: Partial<ShopFilters>) => shopHref(base, { ...filters, ...patch });
  const customPrice = filters.min !== undefined || filters.max !== undefined;

  // Hidden fields carry the other filters through the custom price form.
  const keep = new URLSearchParams(
    shopHref("", { ...filters, price: undefined, min: undefined, max: undefined }).split("?")[1] ?? "",
  );

  // Ticked brands first, then the busiest; the long tail folds away.
  const brands = [
    ...facets.brands.filter((b) => filters.brands.includes(b.key)),
    ...facets.brands.filter((b) => !filters.brands.includes(b.key)),
  ];
  const shownBrands = brands.slice(0, Math.max(VISIBLE_BRANDS, filters.brands.length));
  const moreBrands = brands.slice(shownBrands.length);
  const brandRow = (brand: (typeof brands)[number]) => (
    <CheckRow
      key={brand.key}
      href={href({ brands: toggled(filters.brands, brand.key) })}
      on={filters.brands.includes(brand.key)}
      label={brand.key}
      count={brand.count}
    />
  );

  return (
    <div>
      <Section title={t.price} selected={filters.price || customPrice ? 1 : 0}>
        <div className="space-y-0.5">
          <RadioRow
            href={href({ price: undefined, min: undefined, max: undefined })}
            on={!filters.price && !customPrice}
            label={t.anyPrice}
          />
          {facets.priceBands.map((band) => (
            <RadioRow
              key={band.key}
              href={href({ price: band.key, min: undefined, max: undefined })}
              on={filters.price === band.key}
              label={t.priceBands[band.key]}
              count={band.count}
            />
          ))}
        </div>
        <Form
          key={`${filters.min ?? ""}-${filters.max ?? ""}`}
          action={`${base}/shop`}
          scroll={false} prefetch={false}
          className="mt-3 flex items-center gap-2"
        >
          {[...keep.entries()].map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          {(["min", "max"] as const).map((field, index) => (
            <label key={field} className="relative min-w-0 flex-1">
              <span className="sr-only">{t[field]}</span>
              <span className="pointer-events-none absolute start-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-faint">
                AED
              </span>
              <input
                name={field}
                type="number"
                inputMode="numeric"
                min={0}
                placeholder={
                  facets.priceRange
                    ? String(index === 0 ? facets.priceRange.min : facets.priceRange.max)
                    : t[field]
                }
                defaultValue={filters[field]}
                className="field py-2 ps-9 pe-1.5 text-xs [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
            </label>
          ))}
          <button type="submit" className="btn btn-dark shrink-0 px-3 py-2 text-xs">
            {t.go}
          </button>
        </Form>
      </Section>

      <Section title={t.brand} selected={filters.brands.length}>
        <div className="space-y-0.5">{shownBrands.map(brandRow)}</div>
        {moreBrands.length > 0 && (
          <details className="group/more [&_summary::-webkit-details-marker]:hidden">
            <summary className="mt-1 cursor-pointer list-none px-2 py-1 text-xs font-semibold text-brand hover:underline group-open/more:hidden">
              {fill(t.showAll, brands.length)}
            </summary>
            <div className="space-y-0.5">{moreBrands.map(brandRow)}</div>
          </details>
        )}
      </Section>

      <Section title={t.condition} selected={filters.conditions.length}>
        <div className="space-y-0.5">
          {facets.conditions.map((grade) => (
            <CheckRow
              key={grade.key}
              href={href({ conditions: toggled(filters.conditions, grade.key) })}
              on={filters.conditions.includes(grade.key)}
              label={(copy.conditions as Record<string, string>)[grade.key] ?? grade.key}
              count={grade.count}
              marker={<span className={`h-2 w-2 shrink-0 rounded-full ${GRADE_DOT[grade.key] ?? "bg-faint"}`} />}
            />
          ))}
        </div>
      </Section>

      {facets.processors.length > 0 && (
        <Section title={t.processor} selected={filters.processors.length}>
          <ChipOptions
            options={facets.processors}
            selected={filters.processors}
            hrefFor={(key) => href({ processors: toggled(filters.processors, key) })}
          />
        </Section>
      )}

      {facets.ram.length > 0 && (
        <Section title={t.ram} selected={filters.ram.length}>
          <ChipOptions
            options={facets.ram}
            selected={filters.ram}
            label={(key) => key.replace(/(\d)(GB|TB)/, "$1 $2")}
            hrefFor={(key) => href({ ram: toggled(filters.ram, key) })}
          />
        </Section>
      )}

      {facets.storage.length > 0 && (
        <Section title={t.storage} selected={filters.storage.length}>
          <ChipOptions
            options={facets.storage}
            selected={filters.storage}
            label={(key) => key.replace(/(\d)(GB|TB)/, "$1 $2")}
            hrefFor={(key) => href({ storage: toggled(filters.storage, key) })}
          />
        </Section>
      )}

      {facets.colors.length > 0 && (
        <Section title={t.colour} selected={filters.colors.length}>
          <div className="grid grid-cols-4 gap-x-1 gap-y-3">
            {facets.colors.map((color) => {
              const on = filters.colors.includes(color.key);
              const hex = COLOR_FAMILIES.find((family) => family.key === color.key)?.hex ?? "#ccc";
              const label = t.colors[color.key];
              const body = (
                <>
                  <span
                    className={`relative grid h-8 w-8 place-items-center rounded-full ring-1 ring-black/10 transition duration-300 ${
                      on ? "scale-105 ring-2 ring-brand ring-offset-2" : "group-hover/swatch:scale-110"
                    }`}
                    style={{ background: hex }}
                  >
                    {on && (
                      <CheckIcon
                        className={`h-3.5 w-3.5 ${["white", "silver", "gold", "titanium", "pink"].includes(color.key) ? "text-ink" : "text-white"}`}
                      />
                    )}
                  </span>
                  <span className={`mt-1.5 block truncate text-[11px] ${on ? "font-semibold text-ink" : "text-muted"}`}>{label}</span>
                  <span className="block text-[10px] text-faint">{color.count}</span>
                </>
              );
              return !on && color.count === 0 ? (
                <span key={color.key} className="flex cursor-not-allowed flex-col items-center text-center opacity-40" aria-disabled="true">
                  {body}
                </span>
              ) : (
                <Link
                  key={color.key}
                  href={href({ colors: toggled(filters.colors, color.key) })}
                  scroll={false} prefetch={false}
                  role="checkbox"
                  aria-checked={on}
                  aria-label={`${label} (${color.count})`}
                  className="group/swatch flex flex-col items-center text-center"
                >
                  {body}
                </Link>
              );
            })}
          </div>
        </Section>
      )}

      <Section title={t.battery} selected={filters.battery ? 1 : 0}>
        <div className="space-y-0.5">
          {facets.battery.map((floor) => {
            const value = Number(floor.key);
            const on = filters.battery === value;
            return (
              <RadioRow
                key={floor.key}
                href={href({ battery: on ? undefined : value })}
                on={on}
                label={<span dir="ltr">{fill(t.batteryAtLeast, floor.key)}</span>}
                count={floor.count}
              />
            );
          })}
        </div>
      </Section>

      <Section title={t.availability} selected={(filters.inStock ? 1 : 0) + (filters.deals ? 1 : 0)}>
        <SwitchRow href={href({ inStock: !filters.inStock })} on={filters.inStock} label={t.inStockOnly} count={facets.inStock} />
        <SwitchRow href={href({ deals: !filters.deals })} on={filters.deals} label={t.onSale} count={facets.deals} />
      </Section>
    </div>
  );
}

/** Labels for the removable chips above the results. */
export function activeChips(copy: Copy, filters: ShopFilters): { key: string; label: string; href: string }[] {
  const base = copy.base;
  const t = copy.shop;
  const href = (patch: Partial<ShopFilters>) => shopHref(base, { ...filters, ...patch });
  const chips: { key: string; label: string; href: string }[] = [];

  if (filters.q) chips.push({ key: "q", label: `“${filters.q}”`, href: href({ q: undefined }) });
  if (filters.price) chips.push({ key: "price", label: t.priceBands[filters.price], href: href({ price: undefined }) });
  if (filters.min !== undefined || filters.max !== undefined) {
    const label =
      filters.min !== undefined && filters.max !== undefined
        ? `${formatAED(filters.min)} – ${formatAED(filters.max)}`
        : filters.min !== undefined
          ? fill(t.priceFrom, filters.min.toLocaleString("en-AE"))
          : fill(t.priceTo, (filters.max ?? 0).toLocaleString("en-AE"));
    chips.push({ key: "range", label, href: href({ min: undefined, max: undefined }) });
  }
  for (const brand of filters.brands) {
    chips.push({ key: `b-${brand}`, label: brand, href: href({ brands: toggled(filters.brands, brand) }) });
  }
  for (const grade of filters.conditions) {
    chips.push({
      key: `c-${grade}`,
      label: (copy.conditions as Record<string, string>)[grade] ?? grade,
      href: href({ conditions: toggled(filters.conditions, grade) }),
    });
  }
  for (const family of filters.processors) {
    chips.push({ key: `p-${family}`, label: family, href: href({ processors: toggled(filters.processors, family) }) });
  }
  for (const size of filters.ram) {
    chips.push({
      key: `r-${size}`,
      label: `${size.replace(/(\d)(GB|TB)/, "$1 $2")} RAM`,
      href: href({ ram: toggled(filters.ram, size) }),
    });
  }
  for (const size of filters.storage) {
    chips.push({ key: `s-${size}`, label: size.replace(/(\d)(GB|TB)/, "$1 $2"), href: href({ storage: toggled(filters.storage, size) }) });
  }
  for (const color of filters.colors) {
    chips.push({
      key: `k-${color}`,
      label: (t.colors as Record<string, string>)[color] ?? color,
      href: href({ colors: toggled(filters.colors, color) }),
    });
  }
  if (filters.battery) chips.push({ key: "battery", label: fill(t.batteryChip, filters.battery), href: href({ battery: undefined }) });
  if (filters.inStock) chips.push({ key: "stock", label: t.inStockOnly, href: href({ inStock: false }) });
  if (filters.deals) chips.push({ key: "deals", label: t.onSale, href: href({ deals: false }) });
  return chips;
}

/** Pill options for a multi-select facet (processor, RAM, storage) with live counts. */
function ChipOptions({
  options,
  selected,
  hrefFor,
  label = (key) => key,
}: {
  options: { key: string; count: number }[];
  selected: string[];
  hrefFor: (key: string) => string;
  label?: (key: string) => string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = selected.includes(option.key);
        const cls = `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
          on
            ? "border-brand bg-brand/8 text-brand shadow-sm shadow-brand/15"
            : "border-line bg-white text-ink-soft hover:-translate-y-0.5 hover:border-brand/30 hover:text-brand"
        }`;
        const body = (
          <>
            <span dir="ltr">{label(option.key)}</span>
            <span className={`text-[10px] font-medium ${on ? "text-brand/70" : "text-faint"}`}>{option.count}</span>
          </>
        );
        return !on && option.count === 0 ? (
          <span key={option.key} className={`${cls} cursor-not-allowed opacity-40`} aria-disabled="true">
            {body}
          </span>
        ) : (
          <Link
            key={option.key}
            href={hrefFor(option.key)}
            scroll={false}
            prefetch={false}
            role="checkbox"
            aria-checked={on}
            className={cls}
          >
            {body}
          </Link>
        );
      })}
    </div>
  );
}
