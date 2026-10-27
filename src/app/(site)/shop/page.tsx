import type { Metadata } from "next";
import Link from "next/link";
import { PackageIcon } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { ShopToolbar } from "@/components/shop-toolbar";
import { getShopProducts } from "@/lib/queries";
import { en as copy } from "@/i18n/copy";
import { CATEGORIES, categoryLabel, CONDITIONS, PRICE_BANDS } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop certified pre-owned devices",
  description:
    "Browse inspected, graded pre-owned iPhones, Android phones, iPads, laptops, smartwatches and accessories in the UAE.",
};

type SearchParams = {
  category?: string;
  condition?: string;
  q?: string;
  sort?: string;
  price?: string;
};

function buildHref(current: SearchParams, patch: Partial<SearchParams>): string {
  const merged = { ...current, ...patch };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const products = await getShopProducts(params);
  const hasFilters = Boolean(params.category || params.condition || params.q || params.price);

  const heading = params.category ? categoryLabel(params.category) : "All Devices";

  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="container-page py-5 sm:py-10">
          <nav className="text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/" className="transition hover:text-brand">
              Home
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-ink">Shop</span>
            {params.category && (
              <>
                <span className="mx-1.5">/</span>
                <span className="text-ink">{categoryLabel(params.category)}</span>
              </>
            )}
          </nav>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-4xl">{heading}</h1>
          <p className="mt-2 hidden max-w-2xl text-sm text-muted sm:block">
            Every device is inspected, graded and priced honestly. Message us on WhatsApp to buy or ask a
            question.
          </p>
        </div>
      </div>

      <div className="container-page py-5 sm:py-8">
        {/* Category filter */}
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <Link
            href={buildHref(params, { category: undefined })}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              !params.category
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-ink-soft hover:border-faint"
            }`}
          >
            All
          </Link>
          {CATEGORIES.map((c) => (
            <Link
              key={c.key}
              href={buildHref(params, { category: c.key })}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                params.category === c.key
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink-soft hover:border-faint"
              }`}
            >
              {c.label}
            </Link>
          ))}
        </div>

        {/* Condition filter */}
        <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:mt-3 sm:flex-wrap sm:overflow-visible sm:px-0">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-faint">Condition</span>
          {CONDITIONS.map((condition) => (
            <Link
              key={condition}
              href={buildHref(params, {
                condition: params.condition === condition ? undefined : condition,
              })}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs transition ${
                params.condition === condition
                  ? "border-brand bg-brand/8 text-brand"
                  : "border-line bg-white text-muted hover:border-faint"
              }`}
            >
              {condition}
            </Link>
          ))}
        </div>

        {/* Price filter — same bands as the home page's "Shop by budget". */}
        <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:mt-3 sm:flex-wrap sm:overflow-visible sm:px-0">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-faint">{copy.shop.price}</span>
          {PRICE_BANDS.map((band) => (
            <Link
              key={band.key}
              href={buildHref(params, { price: params.price === band.key ? undefined : band.key })}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs transition ${
                params.price === band.key
                  ? "border-brand bg-brand/8 text-brand"
                  : "border-line bg-white text-muted hover:border-faint"
              }`}
            >
              {copy.shop.priceBands[band.key]}
            </Link>
          ))}
          {hasFilters && (
            <Link href="/shop" className="ms-1 shrink-0 whitespace-nowrap text-xs font-medium text-brand hover:underline">
              Clear all
            </Link>
          )}
        </div>

        <div className="mt-4 sm:mt-6">
          <ShopToolbar resultCount={products.length} />
        </div>

        {products.length === 0 ? (
          <div className="mt-10 grid place-items-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-20 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-faint ring-1 ring-line">
              <PackageIcon />
            </span>
            <h2 className="mt-4 text-base font-semibold text-ink">No devices match those filters</h2>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Try a different category or clear the filters. New stock arrives most weeks.
            </p>
            <Link href="/shop" className="btn btn-primary mt-5">
              Reset filters
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 8} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
