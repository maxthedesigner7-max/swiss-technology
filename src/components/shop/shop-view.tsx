import Link from "next/link";
import { BrandLogo } from "@/components/brand-icons";
import { CategoryGlyph, categoryIcon, CloseIcon, FilterIcon, GridIcon, PackageIcon, WhatsAppIcon } from "@/components/icons";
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
  splitByStock,
  toggled,
  paginateItems,
  PAGE_SIZE,
  type ShopSearchParams,
} from "@/lib/shop-filters";
import { getVisibleCategories } from "@/lib/categories";
import { categoryBadgeIn, categoryDescriptionIn, categoryLabelIn } from "@/lib/category-list";
import { formatAED } from "@/lib/format";
import { serializeJsonLd } from "@/lib/json-ld";
import { absoluteUrl } from "@/lib/seo";
import { whatsappLink } from "@/lib/site";

/** The shop page, shared by the English and Arabic storefronts. */
export async function ShopView({
  locale,
  params,
  categoryPage = false,
}: {
  locale: Locale;
  params: ShopSearchParams;
  /** True on a category's own page: adds the intro text, brand links and list data. */
  categoryPage?: boolean;
}) {
  const copy = dictionaries[locale] as unknown as Copy;
  const base = copy.base;
  const t = copy.shop;
  const filters = parseShopParams(params);

  const [all, categories] = await Promise.all([getAllActiveProducts(), getVisibleCategories()]);
  const searchContext = { categories };
  const facets = buildFacets(all, filters, categories.map((category) => category.key), searchContext);
  const products = sortProducts(filterProducts(all, filters, searchContext), filters.sort);
  // Devices that can be bought come first and are the ones counted; sold-out
  // listings follow under "Recently sold", whatever the sort.
  const { available, sold } = splitByStock(products);
  const pagination = paginateItems(available, filters.page, PAGE_SIZE);
  const paginatedAvailable = pagination.items;

  const active = activeFilterCount(filters);
  const chips = activeChips(copy, filters);
  const clearHref = shopHref(base, clearedFilters(filters));
  const categoryLabel = (key: string) => categoryLabelIn(categories, key, locale);
  const heading = filters.category ? categoryLabel(filters.category) : t.allDevices;
  const [countBefore, countAfter = ""] = (available.length === 1 ? t.countOne : t.countMany).split("{n}");
  const allCount = facets.categories.reduce((sum, c) => sum + c.count, 0);

  // One-tap shortcuts for phones (the filter panel is a drawer there).
  const conditionName = (copy.conditions as Record<string, string>)["Like New"] ?? "Like New";
  const quickFilters = [
    {
      key: "price",
      label: t.priceBands["under-1000"],
      on: filters.price === "under-1000",
      href: shopHref(base, { ...filters, price: filters.price === "under-1000" ? undefined : "under-1000" }),
    },
    {
      key: "grade",
      label: conditionName,
      on: filters.conditions.includes("Like New"),
      href: shopHref(base, { ...filters, conditions: toggled(filters.conditions, "Like New") }),
    },
    {
      key: "battery",
      label: t.batteryChip.replace("{n}", "90"),
      on: filters.battery === 90,
      href: shopHref(base, { ...filters, battery: filters.battery === 90 ? undefined : 90 }),
    },
    {
      key: "deals",
      label: t.onSale,
      on: filters.deals,
      href: shopHref(base, { ...filters, deals: !filters.deals }),
    },
  ];
  const fromPrice = available.length ? Math.min(...available.map((product) => product.price)) : null;
  const activeCategory = filters.category ? categories.find((entry) => entry.key === filters.category) : undefined;
  const customDescription = filters.category ? categoryDescriptionIn(categories, filters.category, locale) : null;
  const categoryBadge = filters.category ? categoryBadgeIn(categories, filters.category, locale) : null;
  const intro =
    categoryPage && filters.category
      ? customDescription ??
        (available.length ? t.categoryIntro : t.categoryIntroEmpty)
          .replaceAll("{name}", heading)
          .replace("{n}", String(available.length))
          .replace("{price}", fromPrice === null ? "" : formatAED(fromPrice))
      : null;
  const categoryBrands = categoryPage
    ? [...new Set(available.map((product) => product.brand).filter(Boolean))].sort()
    : [];
  const listLd =
    categoryPage && available.length
      ? {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: heading,
          url: absoluteUrl(`${locale === "ar" ? "/ar" : ""}/category/${filters.category}`),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: available.slice(0, 24).map((product, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: absoluteUrl(`${base}/products/${product.slug}`),
              name: product.name,
            })),
          },
        }
      : null;

  return (
    <>
      {listLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(listLd) }} />}
      <div className="container-page pt-4">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted max-sm:hidden" aria-label="Breadcrumb">
          <Link href={`${base}/`} className="py-1 transition hover:text-brand">
            {copy.nav.home}
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`${base}/shop`} className={filters.category ? "py-1 transition hover:text-brand" : "py-1 text-brand"}>
            {copy.nav.shop}
          </Link>
          {filters.category && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-brand">{heading}</span>
            </>
          )}
        </nav>
        <h1 className="flex flex-wrap items-center gap-2.5 text-2xl font-normal text-ink max-sm:pt-4 sm:mt-3 sm:text-[28px]">
          {categoryPage && activeCategory && (
            <span className="icon-tile icon-tile-fill h-9 w-9 shrink-0">
              <CategoryGlyph categoryKey={activeCategory.key} name={activeCategory.name} icon={activeCategory.icon} className="h-4 w-4" />
            </span>
          )}
          <span>
            {heading} <span className="text-faint">({available.length})</span>
          </span>
          {categoryPage && categoryBadge && (
            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
              {categoryBadge}
            </span>
          )}
        </h1>
        {intro ? (
          <p className="mt-1 max-w-3xl text-sm text-muted">{intro}</p>
        ) : (
          <p className="mt-1 hidden max-w-3xl text-sm text-muted sm:block">{t.subtitle}</p>
        )}
        {categoryBrands.length > 1 && (
          <nav className="mt-3 flex flex-wrap items-center gap-2" aria-label={t.shopByBrand.replace("{name}", heading)}>
            {categoryBrands.map((brand) => (
              <Link
                key={brand}
                href={shopHref(base, { ...filters, brands: [brand] })}
                prefetch={false}
                className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink transition hover:border-ink hover:text-brand"
              >
                <BrandLogo name={brand} className="h-3.5 w-3.5" />
                {brand}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <div className="container-page py-5">
        {/* Categories: quick switching, with how many devices each has under the current filters. */}
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {[{ key: undefined as string | undefined, count: allCount }, ...facets.categories].map((category) => {
            const on = filters.category === category.key;
            return (
              <Link
                key={category.key ?? "all"}
                href={shopHref(base, { ...filters, category: category.key })}
                scroll={false} prefetch={false}
                className={`flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-[13px] font-semibold transition ${
                  on
                    ? "border-ink bg-ink text-white"
                    : "border-black/15 bg-white text-ink shadow-[0_2px_8px_rgba(0,0,0,0.06)] hover:border-ink"
                }`}
              >
                {(() => {
                  const match = category.key ? categories.find((entry) => entry.key === category.key) : undefined;
                  const Icon = category.key
                    ? categoryIcon(category.key, match?.name ?? "", match?.icon)
                    : GridIcon;
                  return <Icon className={`h-4 w-4 ${on ? "text-white" : "text-brand"}`} />;
                })()}
                {category.key ? categoryLabel(category.key) : t.all}
                <span className={`text-xs font-medium ${on ? "text-white/60" : "text-faint"}`}>{category.count}</span>
              </Link>
            );
          })}
        </div>

        <div className="no-scrollbar -mx-4 mt-2.5 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 lg:hidden">
          {quickFilters.map((quick) => (
            <Link
              key={quick.key}
              href={quick.href}
              scroll={false}
              prefetch={false}
              aria-pressed={quick.on}
              className={`inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition ${
                quick.on ? "border-brand bg-brand/5 text-brand" : "border-rule bg-white text-ink-soft hover:border-ink"
              }`}
            >
              {quick.label}
            </Link>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr] lg:gap-10">
          {/* Desktop filters */}
          <aside className="hidden lg:block">
            <div className="sticky top-[86px] max-h-[calc(100vh-6.5rem)] overflow-y-auto pe-2">
              <div className="flex items-center justify-between border-b border-rule pb-3">
                <p className="flex items-center gap-2 text-[15px] font-bold text-ink">
                  <FilterIcon className="h-4 w-4" />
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
            <div className="rounded-md bg-surface p-3 sm:px-5">
            <ShopToolbar>
              <FilterDrawer
                title={t.filters}
                closeLabel={t.closeFilters}
                clearLabel={t.clearAll}
                clearHref={clearHref}
                showLabel={t.showResults.replace("{n}", String(available.length))}
                activeCount={active}
              >
                <FilterPanel copy={copy} filters={filters} facets={facets} />
              </FilterDrawer>
            </ShopToolbar>
            </div>

            <div className={`mt-4 flex flex-wrap items-center gap-2 ${chips.length === 0 ? "max-sm:hidden" : ""}`}>
              <p className="me-2 text-xs text-muted max-sm:hidden">
                {countBefore}
                <strong className="font-semibold text-ink">{available.length}</strong>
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
              <div className="relative mt-6 grid place-items-center overflow-hidden rounded-lg border border-dashed border-rule bg-surface/60 px-6 py-20 text-center">
                <span className="animate-float relative grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
                  <PackageIcon />
                </span>
                <h2 className="relative mt-4 text-base font-semibold text-ink" dir="auto">
                  {filters.q ? t.noResultsFor.replace("{q}", filters.q) : t.noResults}
                </h2>
                <p className="relative mt-1 max-w-sm text-sm text-muted">{filters.q ? t.noResultsSearchHint : t.noResultsHint}</p>
                {filters.q && (
                  <div className="relative mt-4 flex flex-wrap justify-center gap-2">
                    {categories
                      .map((category) => ({ key: category.key, count: all.filter((product) => product.category === category.key && product.stock > 0).length }))
                      .filter((category) => category.count > 0)
                      .map((category) => (
                        <Link
                          key={category.key}
                          href={shopHref(base, { ...clearedFilters(filters), category: category.key })}
                          className="rounded-full border border-rule bg-white px-4 py-2 text-[13px] font-semibold text-ink transition hover:border-ink"
                        >
                          {categoryLabel(category.key)} <span className="text-xs font-medium text-muted">{category.count}</span>
                        </Link>
                      ))}
                  </div>
                )}
                <Link href={shopHref(base, clearedFilters({ ...filters, category: undefined }))} className="btn btn-primary relative mt-5">
                  {t.resetFilters}
                </Link>
                {filters.q && (
                  <a
                    href={whatsappLink(t.whatsappLooking.replace("{q}", filters.q))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    {t.askWhatsApp}
                  </a>
                )}
              </div>
            ) : (
              <>
                <h2 className="sr-only">{copy.store.searchProducts}</h2>
                {paginatedAvailable.length > 0 && (
                  <div className="stagger-in mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10 xl:grid-cols-4">
                    {paginatedAvailable.map((product, index) => (
                      <ProductCard key={product.id} product={product} copy={copy} priority={index < 6} index={index} />
                    ))}
                  </div>
                )}
                {pagination.totalPages > 1 && (
                  <nav
                    className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6"
                    aria-label={locale === "ar" ? "التنقل بين الصفحات" : "Pagination"}
                  >
                    <p className="text-xs text-muted">
                      {locale === "ar"
                        ? `عرض ${pagination.from}–${pagination.to} من أصل ${pagination.total} جهاز`
                        : `Showing ${pagination.from}–${pagination.to} of ${pagination.total} devices`}
                    </p>

                    <div className="flex items-center gap-1.5">
                      {pagination.hasPrev ? (
                        <Link
                          href={shopHref(base, { ...filters, page: pagination.page - 1 })}
                          scroll={true}
                          prefetch={false}
                          className="inline-flex h-10 items-center justify-center rounded-md border border-rule bg-white px-3 text-xs font-semibold text-ink transition hover:border-ink hover:text-brand"
                        >
                          {locale === "ar" ? "السابق" : "Previous"}
                        </Link>
                      ) : (
                        <span className="inline-flex h-9 cursor-not-allowed items-center justify-center rounded-md border border-line bg-surface px-3 text-xs font-medium text-faint opacity-60">
                          {locale === "ar" ? "السابق" : "Previous"}
                        </span>
                      )}

                      {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                        .filter((p) => {
                          if (pagination.totalPages <= 7) return true;
                          if (p === 1 || p === pagination.totalPages) return true;
                          return Math.abs(p - pagination.page) <= 1;
                        })
                        .map((p, idx, arr) => {
                          const prev = arr[idx - 1];
                          const showEllipsis = prev && p - prev > 1;
                          const isCurrent = p === pagination.page;
                          return (
                            <span key={p} className="inline-flex items-center">
                              {showEllipsis && <span className="px-1 text-xs text-faint">…</span>}
                              {isCurrent ? (
                                <span
                                  aria-current="page"
                                  className="inline-flex h-10 min-w-10 items-center justify-center rounded-md bg-brand px-3 text-xs font-bold text-white shadow-sm"
                                >
                                  {p}
                                </span>
                              ) : (
                                <Link
                                  href={shopHref(base, { ...filters, page: p })}
                                  scroll={true}
                                  prefetch={false}
                                  className="inline-flex h-10 min-w-10 items-center justify-center rounded-md border border-rule bg-white px-3 text-xs font-semibold text-ink transition hover:border-ink hover:text-brand"
                                >
                                  {p}
                                </Link>
                              )}
                            </span>
                          );
                        })}

                      {pagination.hasNext ? (
                        <Link
                          href={shopHref(base, { ...filters, page: pagination.page + 1 })}
                          scroll={true}
                          prefetch={false}
                          className="inline-flex h-10 items-center justify-center rounded-md border border-rule bg-white px-3 text-xs font-semibold text-ink transition hover:border-ink hover:text-brand"
                        >
                          {locale === "ar" ? "التالي" : "Next"}
                        </Link>
                      ) : (
                        <span className="inline-flex h-9 cursor-not-allowed items-center justify-center rounded-md border border-line bg-surface px-3 text-xs font-medium text-faint opacity-60">
                          {locale === "ar" ? "التالي" : "Next"}
                        </span>
                      )}
                    </div>
                  </nav>
                )}
                {sold.length > 0 && (
                  <section aria-labelledby="recently-sold" className={available.length > 0 ? "mt-14 border-t border-rule pt-8" : "mt-6"}>
                    <h2 id="recently-sold" className="text-lg font-semibold text-ink">
                      {t.recentlySold} <span className="font-normal text-faint">({sold.length})</span>
                    </h2>
                    <p className="mt-1 max-w-2xl text-sm text-muted">{t.recentlySoldHint}</p>
                    <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10 xl:grid-cols-4">
                      {sold.map((product, index) => (
                        <ProductCard key={product.id} product={product} copy={copy} priority={available.length === 0 && index < 6} index={index} />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
