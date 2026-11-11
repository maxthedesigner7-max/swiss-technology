import Link from "next/link";
import { CloseIcon, FilterIcon, PackageIcon } from "@/components/icons";
import { GlowBackdrop } from "@/components/premium";
import { ProductCard } from "@/components/product-card";
import { FilterDrawer } from "@/components/shop/filter-drawer";
import { activeChips, FilterPanel } from "@/components/shop/filter-panel";
import { ShopToolbar } from "@/components/shop-toolbar";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { getAllActiveProducts } from "@/lib/queries";
import {
  activeFilterCount,
  buildFacets,
  clearedFilters,
  filterProducts,
  parseShopParams,
  shopHref,
  sortProducts,
  type ShopSearchParams,
} from "@/lib/shop-filters";
import { getVisibleCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";

/** The shop page, shared by the English and Arabic storefronts. */
export async function ShopView({ locale, params }: { locale: Locale; params: ShopSearchParams }) {
  const copy = dictionaries[locale] as unknown as Copy;
  const base = copy.base;
  const t = copy.shop;
  const filters = parseShopParams(params);

  const [all, categories] = await Promise.all([getAllActiveProducts(), getVisibleCategories()]);
  const facets = buildFacets(all, filters, categories.map((category) => category.key));
  const products = sortProducts(filterProducts(all, filters), filters.sort);

  const active = activeFilterCount(filters);
  const chips = activeChips(copy, filters);
  const clearHref = shopHref(base, clearedFilters(filters));
  const categoryLabel = (key: string) => categoryLabelIn(categories, key, locale);
  const heading = filters.category ? categoryLabel(filters.category) : t.allDevices;
  const [countBefore, countAfter = ""] = (products.length === 1 ? t.countOne : t.countMany).split("{n}");
  const allCount = facets.categories.reduce((sum, c) => sum + c.count, 0);

  return (
    <>
      <div className="relative overflow-hidden border-b border-line bg-surface">
        <GlowBackdrop />
        <div className="container-page relative py-6 sm:py-12">
          <nav
            className="animate-rise inline-flex items-center rounded-full border border-line bg-white/80 px-3 py-1 text-xs text-muted backdrop-blur"
            aria-label="Breadcrumb"
          >
            <Link href={`${base}/`} className="transition hover:text-brand">
              {copy.nav.home}
            </Link>
            <span className="mx-1.5">/</span>
            <Link href={`${base}/shop`} className={filters.category ? "transition hover:text-brand" : "text-ink"}>
              {copy.nav.shop}
            </Link>
            {filters.category && (
              <>
                <span className="mx-1.5">/</span>
                <span className="text-ink">{heading}</span>
              </>
            )}
          </nav>
          <h1 className="animate-rise mt-3 text-3xl font-bold tracking-tight [--delay:100ms] sm:text-5xl">
            <span className="text-gradient-brand">{heading}</span>
          </h1>
          <p className="animate-rise mt-3 hidden max-w-2xl text-sm text-muted [--delay:200ms] sm:block sm:text-base">
            {t.subtitle}
          </p>
        </div>
      </div>

      <div className="container-page py-5 sm:py-8">
        {/* Categories: quick switching, with how many devices each has under the current filters. */}
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {[{ key: undefined as string | undefined, count: allCount }, ...facets.categories].map((category) => {
            const on = filters.category === category.key;
            return (
              <Link
                key={category.key ?? "all"}
                href={shopHref(base, { ...filters, category: category.key })}
                scroll={false} prefetch={false}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs sm:px-3.5 sm:py-1.5 font-semibold transition ${
                  on
                    ? "border-ink bg-ink text-white shadow-md shadow-ink/20"
                    : "border-line bg-white text-ink-soft hover:-translate-y-0.5 hover:border-brand/30 hover:text-brand"
                }`}
              >
                {category.key ? categoryLabel(category.key) : t.all}
                <span className={`text-[10px] font-medium ${on ? "text-white/60" : "text-faint"}`}>{category.count}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-8 sm:mt-6 lg:grid-cols-[264px_1fr]">
          {/* Desktop filters */}
          <aside className="hidden lg:block">
            <div className="card sticky top-32 max-h-[calc(100vh-9rem)] overflow-y-auto px-5 pb-2 pt-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <p className="flex items-center gap-2 text-sm font-bold text-ink">
                  <FilterIcon className="h-4 w-4 text-brand" />
                  {t.filters}
                </p>
                {active > 0 && (
                  <Link href={clearHref} scroll={false} prefetch={false} className="text-xs font-semibold text-brand hover:underline">
                    {t.clearAll}
                  </Link>
                )}
              </div>
              <FilterPanel copy={copy} filters={filters} facets={facets} />
            </div>
          </aside>

          <div className="min-w-0">
            <ShopToolbar>
              <FilterDrawer
                title={t.filters}
                closeLabel={t.closeFilters}
                clearLabel={t.clearAll}
                clearHref={clearHref}
                showLabel={t.showResults.replace("{n}", String(products.length))}
                activeCount={active}
              >
                <FilterPanel copy={copy} filters={filters} facets={facets} />
              </FilterDrawer>
            </ShopToolbar>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <p className="me-2 text-xs text-muted">
                {countBefore}
                <strong className="font-semibold text-ink">{products.length}</strong>
                {countAfter}
              </p>
              {chips.map((chip) => (
                <Link
                  key={chip.key}
                  href={chip.href}
                  scroll={false} prefetch={false}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/5 px-3 py-2 text-xs sm:py-1 font-semibold text-brand transition hover:border-brand hover:bg-brand hover:text-white"
                >
                  <span dir="auto">{chip.label}</span>
                  <CloseIcon className="h-3 w-3 opacity-70 group-hover:opacity-100" />
                </Link>
              ))}
              {chips.length > 1 && (
                <Link href={clearHref} scroll={false} prefetch={false} className="text-xs font-semibold text-muted underline-offset-2 hover:text-brand hover:underline">
                  {t.clearAll}
                </Link>
              )}
            </div>

            {products.length === 0 ? (
              <div className="relative mt-6 grid place-items-center overflow-hidden rounded-3xl border border-dashed border-line bg-surface/60 px-6 py-20 text-center">
                <GlowBackdrop />
                <span className="animate-float relative grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
                  <PackageIcon />
                </span>
                <h2 className="relative mt-4 text-base font-semibold text-ink">{t.noResults}</h2>
                <p className="relative mt-1 max-w-sm text-sm text-muted">{t.noResultsHint}</p>
                <Link href={shopHref(base, clearedFilters({ ...filters, category: undefined }))} className="btn btn-primary relative mt-5">
                  {t.resetFilters}
                </Link>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {products.map((product, index) => (
                  <ProductCard key={product.id} product={product} priority={index < 6} index={index} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
