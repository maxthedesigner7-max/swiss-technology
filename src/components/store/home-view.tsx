import Link from "next/link";
import {
  CategoryGlyph,
  ChevronRightIcon,
  ClockIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PhoneIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { HomeHero } from "@/components/home-hero";
import { ProductCard } from "@/components/product-card";
import { StaticImage } from "@/components/static-image";
import { CategoryTileGrid } from "@/components/store/category-tiles";
import { Rail } from "@/components/store/rail";
import { ShelfGrid } from "@/components/store/shelf-grid";
import { ShelfTabs } from "@/components/store/shelf-tabs";
import { TrustStrip } from "@/components/store/trust-strip";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { BrandLogo } from "@/components/brand-icons";
import { getCategories } from "@/lib/categories";
import {
  categoryBadgeIn,
  categoryDescriptionIn,
  categoryHref,
  categoryLabelIn,
  type CategoryInfo,
} from "@/lib/category-list";
import { storeStatus } from "@/lib/opening-hours";
import { getAllActiveProducts, getNewArrivals, type ProductView } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { MAPS_DIRECTIONS_URL, MAPS_PLACE_URL, SITE, whatsappLink } from "@/lib/site";
import { buildMenu, discountOf, showcase, type MenuCategory } from "@/lib/store-menu";

/*
 * The home page, built for phones first: the banner, every category at a
 * glance, price drops, why buy here, one product shelf with a tab per
 * category, brands, the grade guide, the store and an About text. Each device
 * appears once per shelf instead of in several rows, and the cards are drawn
 * on the server, so a phone has little to set up. Shared by the English and
 * Arabic storefronts; everything shown is worked out from the live catalogue.
 */

/** Cards per shelf tab: multiple rows on a laptop; phones show the first twelve (3 × 4). */
const SHELF = 30;
const DEALS = 32;
const NEW_ARRIVALS = 6;
const BRANDS = 20;

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** Cards only need the listing basics; leave the long text out of the page payload. */
function forCard(product: ProductView): ProductView {
  return { ...product, description: "", descriptionAr: null, features: [], featuresAr: [] };
}

function inStockFirst(products: ProductView[]): ProductView[] {
  return [...products.filter((product) => product.stock > 0), ...products.filter((product) => product.stock <= 0)];
}

function SectionTitle({ id, title, href, linkLabel }: { id?: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="store-title">
        {title}
      </h2>
      {href && linkLabel && (
        <Link prefetch={false} href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline">
          {linkLabel}
          <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </Link>
      )}
    </div>
  );
}

export async function HomeView({ locale }: { locale: Locale }) {
  const copy = dictionaries[locale] as unknown as Copy;
  const t = copy.store;
  const base = copy.base;
  const [products, categories, settings, newArrivals] = await Promise.all([
    getAllActiveProducts(),
    getCategories(),
    getStoreSettings(),
    getNewArrivals(NEW_ARRIVALS),
  ]);
  const label = (key: string) => categoryLabelIn(categories, key, locale);
  const menu = buildMenu(products, categories);
  const onHome = new Set(categories.filter((category) => category.showOnHome).map((category) => category.key));
  const homeCategories = menu.filter((category) => onHome.has(category.key));
  const homeSections = categories
    .filter((category) => category.visible && category.showHomeSection)
    .map((category) => ({
      category,
      products: showcase(
        products.filter((product) => product.category === category.key),
        category.homeLimit ?? 8,
      ),
    }))
    .filter((entry) => entry.products.length > 0);

  const inStock = products.filter((product) => product.stock > 0);
  const deals = inStock.filter((product) => discountOf(product) > 0).sort((a, b) => discountOf(b) - discountOf(a));

  // One shelf: "All" (featured first), then a tab per home-page category.
  const shelf = [
    {
      key: "all",
      label: t.shelfAll,
      count: inStock.length,
      href: `${base}/shop`,
      cta: fill(t.seeAllDevices, { n: inStock.length }),
      products: showcase(products, SHELF),
    },
    ...homeCategories.map((category) => ({
      key: category.key,
      label: label(category.key),
      count: category.count,
      href: categoryHref(base, category.key),
      cta: fill(t.shopAllIn, { category: label(category.key) }),
      products: inStockFirst(products.filter((product) => product.category === category.key)).slice(0, SHELF),
    })),
  ].filter((tab) => tab.products.length > 0);

  const brandTally = new Map<string, number>();
  for (const product of inStock) brandTally.set(product.brand, (brandTally.get(product.brand) ?? 0) + 1);
  const brands = [...brandTally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, BRANDS);

  return (
    <>
      <HomeHero locale={locale} products={products} />

      <TrustStrip copy={copy} deliveryDays={settings.deliveryEnabled ? SITE.deliveryDays : undefined} />

      {homeCategories.length > 0 && <CategoryTiles copy={copy} categories={homeCategories} label={label} />}

      {deals.length > 0 && <PriceDrops copy={copy} deals={deals.slice(0, DEALS).map(forCard)} total={deals.length} top={Math.round(discountOf(deals[0]) * 100)} />}

      {newArrivals.length > 0 && <NewArrivals copy={copy} products={newArrivals.map(forCard)} />}

      {shelf.length > 0 && (
        <section data-reveal className="container-page pt-10 sm:pt-14">
          <ShelfTabs
            title={t.shelfTitle}
            label={t.shelfLabel}
            tabs={shelf.map((tab) => ({ key: tab.key, label: tab.label, count: tab.count, href: tab.href, cta: tab.cta }))}
            first={<ShelfGrid copy={copy} products={shelf[0].products.map(forCard)} />}
            rest={shelf.slice(1).map((tab) => tab.products.map(forCard))}
          />
        </section>
      )}

      {homeSections.map(({ category, products: sectionProducts }) => (
        <CategorySection
          key={category.key}
          copy={copy}
          category={category}
          categories={categories}
          products={sectionProducts.map(forCard)}
        />
      ))}

      {brands.length > 0 && <Brands copy={copy} brands={brands} />}

      <StoreVisit copy={copy} />
    </>
  );
}

/* ------------------------------------------------------------------ */

/** Every category at a glance: 3 × 2 small tiles on phones, one row of six on laptops, and a link to all of them. */
function CategoryTiles({
  copy,
  categories,
  label,
}: {
  copy: Copy;
  categories: MenuCategory[];
  label: (key: string) => string;
}) {
  const t = copy.store;
  return (
    <section className="container-page pt-6 sm:pt-10" aria-labelledby="home-categories">
      <SectionTitle id="home-categories" title={t.shopByCategory} href={`${copy.base}/categories`} linkLabel={t.viewAllCategories} />
      <CategoryTileGrid copy={copy} categories={categories} label={label} />
    </section>
  );
}

/** The price-drops panel and its shelf: a slim banner over the shelf on phones, side by side on laptops. */
function PriceDrops({ copy, deals, total, top }: { copy: Copy; deals: ProductView[]; total: number; top: number }) {
  const t = copy.store;
  const href = `${copy.base}/shop?deals=1&sort=discount`;
  const photo = deals.find((product) => product.images.length > 0)?.images[0];
  return (
    <section data-reveal className="container-page pt-8 sm:pt-14" aria-labelledby="home-deals">
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)] lg:items-stretch">
        <Link
          prefetch={false}
          href={href}
          className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-xl bg-bar bg-[radial-gradient(120%_90%_at_0%_0%,rgb(255_255_255/0.18),transparent_55%),radial-gradient(90%_80%_at_100%_100%,rgb(0_0_0/0.25),transparent_60%)] px-4 py-3.5 text-white sm:min-h-[300px] sm:flex-col sm:items-start sm:justify-center sm:p-10"
        >
          {photo && (
            <span className="absolute -bottom-10 -end-10 hidden h-48 w-48 overflow-hidden rounded-full ring-8 ring-white/15 sm:block">
              <StaticImage
                src={photo}
                alt=""
                fill
                sizes="192px"
                className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-110"
              />
            </span>
          )}
          <div className="relative min-w-0 sm:max-w-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 rtl:tracking-normal sm:text-xs">{t.dealsEyebrow}</p>
            <h2 id="home-deals" className="mt-0.5 text-xl font-extrabold leading-tight sm:mt-2 sm:text-4xl">
              <span className="sm:hidden">{fill(t.dealsUpTo, { n: top })}</span>
              <span className="max-sm:hidden">{t.dealsTitle}</span>
            </h2>
            <p className="mt-0.5 text-xs text-white/85 sm:hidden">{fill(copy.hero.dealsCount, { n: total })}</p>
            <p className="mt-4 hidden rounded-full bg-white px-4 py-1.5 text-lg font-extrabold text-brand sm:inline-block">{fill(t.dealsUpTo, { n: top })}</p>
            <p className="mt-4 hidden max-w-[16rem] text-sm leading-relaxed text-white/85 sm:block">{t.dealsBody}</p>
          </div>
          <span className="relative inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-ink shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)] transition group-hover:bg-white/90 sm:mt-6 sm:px-5 sm:py-2.5 sm:text-sm">
            {t.dealsCta}
            <ChevronRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
          </span>
        </Link>
        <div className="min-w-0">
          <div className="hidden justify-end lg:flex">
            <Link prefetch={false} href={href} className="group inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
              {t.viewAll}
              <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
            </Link>
          </div>
          <Rail label={t.dealsShelfLabel} variant="half" className="lg:mt-4">
            {deals.map((product) => (
              <ProductCard key={product.id} product={product} copy={copy} />
            ))}
          </Rail>
        </div>
      </div>
    </section>
  );
}

/** Dedicated category section enabled from Admin → Categories ("Show own section on home page"). */
function CategorySection({
  copy,
  category,
  categories,
  products,
}: {
  copy: Copy;
  category: CategoryInfo;
  categories: CategoryInfo[];
  products: ProductView[];
}) {
  const t = copy.store;
  const title = categoryLabelIn(categories, category.key, copy.locale);
  const description = categoryDescriptionIn(categories, category.key, copy.locale);
  const badge = categoryBadgeIn(categories, category.key, copy.locale);
  const href = categoryHref(copy.base, category.key);

  return (
    <section data-reveal className="container-page pt-10 sm:pt-14" aria-labelledby={`home-cat-${category.key}`}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="icon-tile icon-tile-fill h-9 w-9 shrink-0">
              <CategoryGlyph categoryKey={category.key} name={category.name} icon={category.icon} className="h-4 w-4" />
            </span>
            <h2 id={`home-cat-${category.key}`} className="store-title">
              {title}
            </h2>
            {badge && (
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
                {badge}
              </span>
            )}
          </div>
          {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
        </div>
        <Link prefetch={false} href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline">
          {fill(t.shopAllIn, { category: title })}
          <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </Link>
      </div>
      <ShelfGrid copy={copy} products={products} />
    </section>
  );
}

/** The brands on the shelf: compact, sleek brand badges. */
function Brands({ copy, brands }: { copy: Copy; brands: [string, number][] }) {
  const t = copy.store;
  return (
    <section data-reveal className="container-page pt-6 sm:pt-8" aria-labelledby="home-brands">
      <SectionTitle id="home-brands" title={t.brandsTitle} />
      <ul className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-3 sm:grid sm:grid-cols-4 sm:gap-2.5 sm:overflow-visible sm:px-0 lg:grid-cols-8">
        {brands.map(([name, count]) => (
          <li key={name} className="shrink-0">
            <Link
              prefetch={false}
              href={`${copy.base}/shop?brand=${encodeURIComponent(name)}`}
              className="lift group flex h-11 min-w-[106px] items-center justify-between gap-2 rounded-lg border border-rule bg-white px-3 transition-colors hover:border-brand hover:bg-brand/5 sm:h-12"
            >
              <div className="flex items-center gap-2">
                <BrandLogo name={name} className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span className="text-xs font-bold text-ink transition group-hover:text-brand sm:text-sm" dir="ltr">
                  {name}
                </span>
              </div>
              <span className="rounded-full bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-faint">
                {count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Newly listed devices: a full product grid under a "New arrivals" heading. */
function NewArrivals({ copy, products }: { copy: Copy; products: ProductView[] }) {
  const t = copy.store;
  return (
    <section data-reveal className="container-page pt-10 sm:pt-14" aria-labelledby="home-new-arrivals">
      <SectionTitle id="home-new-arrivals" title={t.newArrivals} />
      <ShelfGrid copy={copy} products={products} />
    </section>
  );
}

/**
 * Address, opening hours with an "Open now" label, actions, and a map preview.
 * Streamlined to be compact and balanced without dominating the screen.
 */
function StoreVisit({ copy }: { copy: Copy }) {
  const h = copy.home;
  const status = storeStatus();
  const statusText = status.open
    ? fill(h.openUntil, { time: status.until })
    : fill(status.tomorrow ? h.opensTomorrow : h.opensToday, { time: status.opens });

  return (
    <section data-reveal className="container-page pt-6 sm:pt-8" aria-labelledby="home-visit">
      <div className="grid overflow-hidden rounded-xl border border-rule bg-white lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col justify-between p-4 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <h2 id="home-visit" className="text-base font-bold text-ink sm:text-lg">
                {h.visitTitle}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  status.open ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                {statusText}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">{h.visitSubtitle}</p>

            <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
              <a href={MAPS_PLACE_URL} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-2.5 text-xs">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>
                  <span className="block font-bold text-ink group-hover:text-brand" dir="ltr">
                    {SITE.street}
                  </span>
                  <span className="block text-muted" dir="ltr">
                    {SITE.city}, {SITE.country}
                  </span>
                </span>
              </a>

              <dl className="space-y-1 text-xs">
                {SITE.hours.map((slot, index) => (
                  <div key={slot.days} className="flex items-center gap-2">
                    <ClockIcon className={`h-3.5 w-3.5 shrink-0 text-brand ${index ? "invisible" : ""}`} />
                    <dt className="text-muted">{h.hoursDays[index] ?? slot.days}</dt>
                    <dd className="ms-auto font-semibold text-ink" dir="ltr">
                      {slot.time}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a href={MAPS_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary h-8 px-3 text-xs">
              <MapPinIcon className="h-3.5 w-3.5" />
              {h.directions}
            </a>
            <a
              href={whatsappLink("Hi Swiss Technology, I'd like to visit the store.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp h-8 px-3 text-xs"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              {copy.product.chatOnWhatsapp}
            </a>
            <a href={`tel:${SITE.phoneHref}`} className="btn btn-outline h-8 px-3 text-xs">
              <PhoneIcon className="h-3.5 w-3.5" />
              <span dir="ltr">{SITE.phone}</span>
            </a>
          </div>
        </div>

        <a
          href={MAPS_PLACE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="map-preview group relative block min-h-[140px] overflow-hidden border-t border-rule lg:border-t-0 lg:border-s"
        >
          <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-brand shadow-md ring-4 ring-brand/15 transition-transform duration-300 group-hover:scale-110">
            <MapPinIcon className="h-5 w-5" />
          </span>
          <span className="absolute bottom-2.5 end-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-ink shadow transition-colors group-hover:bg-ink group-hover:text-white">
            {h.mapOpen}
            <ExternalLinkIcon className="h-3 w-3" />
          </span>
        </a>
      </div>
    </section>
  );
}
