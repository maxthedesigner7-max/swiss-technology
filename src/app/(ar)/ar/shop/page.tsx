import type { Metadata } from "next";
import Link from "next/link";
import { PackageIcon } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { ShopToolbar } from "@/components/shop-toolbar";
import { getShopProducts } from "@/lib/queries";
import { ar } from "@/i18n/copy";
import { CATEGORIES, CONDITIONS, PRICE_BANDS } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تصفح جميع الأجهزة",
  description:
    "تصفح آيفون وهواتف أندرويد وآيباد وأجهزة لابتوب وساعات ذكية وإكسسوارات مستعملة ومفحوصة في الإمارات.",
};

type SearchParams = {
  category?: string;
  condition?: string;
  q?: string;
  sort?: string;
  price?: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  iphone: "آيفون",
  "android-phones": "هواتف أندرويد",
  ipad: "آيباد",
  laptops: "أجهزة لابتوب",
  smartwatches: "ساعات ذكية",
  accessories: "إكسسوارات",
};

const CONDITION_LABELS: Record<string, string> = {
  "Like New": "كالجديد",
  Excellent: "ممتاز",
  Good: "جيد",
  Fair: "مقبول",
};

function buildHref(current: SearchParams, patch: Partial<SearchParams>): string {
  const merged = { ...current, ...patch };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `/ar/shop?${qs}` : "/ar/shop";
}

export default async function ArabicShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const products = await getShopProducts(params);
  const hasFilters = Boolean(params.category || params.condition || params.q || params.price);

  const heading = params.category
    ? (CATEGORY_LABELS[params.category] ?? params.category)
    : "جميع الأجهزة";

  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="container-page py-5 sm:py-10">
          <nav className="text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/ar" className="transition hover:text-brand">
              الرئيسية
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-ink">المتجر</span>
            {params.category && (
              <>
                <span className="mx-1.5">/</span>
                <span className="text-ink">{CATEGORY_LABELS[params.category] ?? params.category}</span>
              </>
            )}
          </nav>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-4xl">{heading}</h1>
          <p className="mt-2 hidden max-w-2xl text-sm text-muted sm:block">
            كل جهاز مفحوص ومُقيَّم وبسعر عادل. راسلنا عبر واتساب للشراء أو للاستفسار.
          </p>
        </div>
      </div>

      <div className="container-page py-5 sm:py-8">
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <Link
            href={buildHref(params, { category: undefined })}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              !params.category
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-ink-soft hover:border-faint"
            }`}
          >
            الكل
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
              {CATEGORY_LABELS[c.key] ?? c.label}
            </Link>
          ))}
        </div>

        <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:mt-3 sm:flex-wrap sm:overflow-visible sm:px-0">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-faint">الحالة</span>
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
              {CONDITION_LABELS[condition] ?? condition}
            </Link>
          ))}
        </div>

        {/* Price filter — same bands as the home page's "Shop by budget". */}
        <div className="no-scrollbar -mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:mt-3 sm:flex-wrap sm:overflow-visible sm:px-0">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-faint">{ar.shop.price}</span>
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
              {ar.shop.priceBands[band.key]}
            </Link>
          ))}
          {hasFilters && (
            <Link href="/ar/shop" className="ms-1 shrink-0 whitespace-nowrap text-xs font-medium text-brand hover:underline">
              مسح الكل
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
            <h2 className="mt-4 text-base font-semibold text-ink">لا توجد أجهزة مطابقة لهذه الفلاتر</h2>
            <p className="mt-1 max-w-sm text-sm text-muted">
              جرّب فئة مختلفة أو امسح الفلاتر. الأجهزة الجديدة تصل كل أسبوع.
            </p>
            <Link href="/ar/shop" className="btn btn-primary mt-5">
              إعادة ضبط الفلاتر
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
