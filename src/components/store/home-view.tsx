import Link from "next/link";
import {
  AwardIcon,
  ChevronRightIcon,
  ClockIcon,
  ExternalLinkIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StoreIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { HomeHero } from "@/components/home-hero";
import { ProductCard } from "@/components/product-card";
import { StaticImage } from "@/components/static-image";
import { Rail } from "@/components/store/rail";
import { ShelfGrid } from "@/components/store/shelf-grid";
import { ShelfTabs } from "@/components/store/shelf-tabs";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { getCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";
import { formatAED } from "@/lib/format";
import { storeStatus } from "@/lib/opening-hours";
import { getAllActiveProducts, type ProductView } from "@/lib/queries";
import { CONDITION_STYLES, CONDITIONS, MAPS_DIRECTIONS_URL, MAPS_PLACE_URL, SITE, whatsappLink } from "@/lib/site";
import { buildMenu, discountOf, showcase, type MenuCategory } from "@/lib/store-menu";

/*
 * The home page, built for phones first: the banner, every category at a
 * glance, price drops, why buy here, one product shelf with a tab per
 * category, brands, the grade guide, the store and an About text. Each device
 * appears once per shelf instead of in several rows, and the cards are drawn
 * on the server, so a phone has little to set up. Shared by the English and
 * Arabic storefronts; everything shown is worked out from the live catalogue.
 */

/** Cards per shelf tab: one row on a laptop; phones show the first four (2 × 2). */
const SHELF = 6;
const DEALS = 8;
const BRANDS = 8;
const WHY_ICONS = [AwardIcon, ShieldCheckIcon, StoreIcon, WhatsAppIcon];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** "1 device" / "21 devices". */
function devicesLabel(t: Copy["store"], n: number): string {
  return fill(n === 1 ? t.device : t.devices, { n });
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
    <div className="flex items-end justify-between gap-4">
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
  const [products, categories] = await Promise.all([getAllActiveProducts(), getCategories()]);
  const label = (key: string) => categoryLabelIn(categories, key, locale);
  const menu = buildMenu(products, categories);
  const onHome = new Set(categories.filter((category) => category.showOnHome).map((category) => category.key));
  const homeCategories = menu.filter((category) => category.count > 0 && onHome.has(category.key));

  const inStock = products.filter((product) => product.stock > 0);
  const deals = inStock.filter((product) => discountOf(product) > 0).sort((a, b) => discountOf(b) - discountOf(a));

  // One shelf: "All" (featured first), then a tab per home-page category.
  const shelf = [
    {
      key: "all",
      label: t.shelfAll,
      count: products.length,
      href: `${base}/shop`,
      cta: fill(t.seeAllDevices, { n: products.length }),
      products: showcase(products, SHELF),
    },
    ...homeCategories.map((category) => ({
      key: category.key,
      label: label(category.key),
      count: category.count,
      href: `${base}/shop?category=${encodeURIComponent(category.key)}`,
      cta: fill(t.shopAllIn, { category: label(category.key) }),
      products: inStockFirst(products.filter((product) => product.category === category.key)).slice(0, SHELF),
    })),
  ].filter((tab) => tab.products.length > 0);

  const brandTally = new Map<string, number>();
  for (const product of products) brandTally.set(product.brand, (brandTally.get(product.brand) ?? 0) + 1);
  const brands = [...brandTally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, BRANDS);

  return (
    <>
      <HomeHero locale={locale} products={products} />

      {homeCategories.length > 0 && <CategoryTiles copy={copy} categories={homeCategories} total={products.length} label={label} />}

      {deals.length > 0 && <PriceDrops copy={copy} deals={deals.slice(0, DEALS).map(forCard)} total={deals.length} top={Math.round(discountOf(deals[0]) * 100)} />}

      <WhyBuy copy={copy} />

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

      {brands.length > 0 && <Brands copy={copy} brands={brands} />}

      <GradeGuide copy={copy} products={products} />

      <StoreVisit copy={copy} />

      <AboutText copy={copy} />
    </>
  );
}

/* ------------------------------------------------------------------ */

/** Every category at a glance: 3 × 2 small tiles on phones, one row of six on laptops. */
function CategoryTiles({
  copy,
  categories,
  total,
  label,
}: {
  copy: Copy;
  categories: MenuCategory[];
  total: number;
  label: (key: string) => string;
}) {
  const t = copy.store;
  return (
    <section className="container-page pt-6 sm:pt-10" aria-labelledby="home-categories">
      <SectionTitle id="home-categories" title={t.shopByCategory} href={`${copy.base}/shop`} linkLabel={fill(t.allDevicesLink, { n: total })} />
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-4 lg:grid-cols-6">
        {categories.map((category) => (
          <li key={category.key} className="min-w-0">
            <Link
              prefetch={false}
              href={`${copy.base}/shop?category=${encodeURIComponent(category.key)}`}
              className="group flex h-full flex-col overflow-hidden rounded-xl bg-surface ring-1 ring-transparent transition-shadow hover:ring-ink/15"
            >
              <span className="relative block aspect-[4/3] overflow-hidden bg-line">
                {category.image && (
                  <StaticImage
                    src={category.image}
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 33vw, 210px"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.06]"
                  />
                )}
              </span>
              <span className="block px-2 pb-2.5 pt-1.5 sm:px-3 sm:pb-3 sm:pt-2">
                <span className="block text-[13px] font-extrabold leading-tight text-ink [overflow-wrap:anywhere] sm:text-[15px]">
                  {label(category.key)}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-muted sm:text-xs">
                  <span className="hidden sm:inline">{devicesLabel(t, category.count)} · </span>
                  {category.fromPrice !== null && fill(t.fromPrice, { price: formatAED(category.fromPrice) })}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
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
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/80 rtl:tracking-normal sm:text-xs">{t.dealsEyebrow}</p>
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
          <Rail label={t.dealsTitle} variant="half" className="lg:mt-4">
            {deals.map((product) => (
              <ProductCard key={product.id} product={product} copy={copy} />
            ))}
          </Rail>
        </div>
      </div>
    </section>
  );
}

/** Why buy here: the four promises in one block (they used to repeat in five places). */
function WhyBuy({ copy }: { copy: Copy }) {
  const t = copy.store;
  return (
    <section data-reveal className="container-page pt-8 sm:pt-14" aria-labelledby="home-why">
      <div className="rounded-xl bg-surface px-4 py-5 sm:px-8 sm:py-8">
        <h2 id="home-why" className="text-base font-extrabold text-ink sm:text-xl">
          {t.whyShop}
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:mt-6 sm:gap-x-6 lg:grid-cols-4">
          {t.whyItems.map((item, index) => {
            const Icon = WHY_ICONS[index] ?? ShieldCheckIcon;
            return (
              <li key={item.title} className="group flex min-w-0 items-start gap-2.5 sm:gap-3">
                <span className="icon-tile icon-tile-fill h-9 w-9 sm:h-11 sm:w-11">
                  <Icon className="icon-nudge h-[18px] w-[18px] sm:h-5 sm:w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-extrabold leading-snug text-ink sm:text-[15px]">{item.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted sm:text-[13px]">{item.body}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** The brands on the shelf: a row to swipe on phones, a grid on larger screens. */
function Brands({ copy, brands }: { copy: Copy; brands: [string, number][] }) {
  const t = copy.store;
  return (
    <section data-reveal className="container-page pt-10 sm:pt-14" aria-labelledby="home-brands">
      <SectionTitle id="home-brands" title={t.brandsTitle} />
      <ul className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-5 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0 lg:grid-cols-8">
        {brands.map(([name, count]) => (
          <li key={name} className="shrink-0">
            <Link
              prefetch={false}
              href={`${copy.base}/shop?brand=${encodeURIComponent(name)}`}
              className="lift group flex h-14 min-w-[104px] flex-col items-center justify-center rounded-lg border border-rule bg-white px-4 transition-colors hover:border-ink sm:h-24"
            >
              <span className="text-base font-black tracking-tight text-ink transition group-hover:text-brand sm:text-xl" dir="ltr">
                {name}
              </span>
              <span className="text-[11px] text-faint sm:text-xs">{devicesLabel(t, count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The four condition grades as one compact list, each opening that grade in the shop. */
function GradeGuide({ copy, products }: { copy: Copy; products: ProductView[] }) {
  const h = copy.home;
  const level: Record<string, number> = { "Like New": 4, Excellent: 3, Good: 2, Fair: 1 };
  return (
    <section data-reveal className="container-page pt-10 sm:pt-14" aria-labelledby="home-grades">
      <SectionTitle id="home-grades" title={h.gradesTitle} href={`${copy.base}/faq`} linkLabel={copy.hero.gradeCta} />
      <p className="mt-1 text-sm text-muted">{h.gradesSubtitle}</p>
      <ul className="mt-4 grid gap-px overflow-hidden rounded-lg border border-rule bg-rule sm:mt-6 sm:grid-cols-2 lg:grid-cols-4">
        {CONDITIONS.map((condition) => {
          const count = products.filter((product) => product.condition === condition).length;
          const name = copy.conditions[condition] ?? condition;
          const tag = CONDITION_STYLES[condition]?.replace(/ring-1 ring-\S+/g, "") ?? "";
          return (
            <li key={condition} className="bg-white">
              <Link
                prefetch={false}
                href={`${copy.base}/shop?condition=${encodeURIComponent(condition)}`}
                className="group flex h-full items-center gap-3 px-3 py-3 transition-colors hover:bg-surface sm:flex-col sm:items-stretch sm:gap-2.5 sm:p-4"
              >
                <span className="flex w-[5.5rem] shrink-0 items-center justify-between gap-2 sm:w-auto">
                  <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-extrabold uppercase rtl:tracking-normal ${tag}`}>{name}</span>
                  <span className="hidden text-xs text-faint sm:inline">{fill(h.gradeCount, { n: count })}</span>
                </span>
                <span className="hidden gap-1 sm:flex" aria-hidden="true">
                  {[0, 1, 2, 3].map((step) => (
                    <span key={step} className={`h-1.5 flex-1 rounded-full ${step < (level[condition] ?? 0) ? "bg-ink" : "bg-line"}`} />
                  ))}
                </span>
                <span className="min-w-0 flex-1 text-[13px] leading-snug text-ink-soft sm:text-sm">{copy.grades[condition]}</span>
                <span className="shrink-0 text-xs text-faint sm:hidden">{fill(h.gradeCount, { n: count })}</span>
                <span className="hidden items-center gap-1 text-xs font-semibold text-brand sm:inline-flex">
                  {fill(h.gradeBrowse, { grade: name })}
                  <ChevronRightIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
                </span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 sm:hidden" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Address, opening hours with an "Open now" label, actions, and a map
 * preview that opens Google Maps. The live map stays on the Contact page:
 * it loads a lot of Google's code, which phones feel while scrolling.
 */
function StoreVisit({ copy }: { copy: Copy }) {
  const h = copy.home;
  const status = storeStatus();
  const statusText = status.open
    ? fill(h.openUntil, { time: status.until })
    : fill(status.tomorrow ? h.opensTomorrow : h.opensToday, { time: status.opens });

  return (
    <section data-reveal className="container-page pt-10 sm:pt-14" aria-labelledby="home-visit">
      <div className="grid overflow-hidden rounded-xl border border-rule lg:grid-cols-[1fr_1.2fr]">
        <a
          href={MAPS_PLACE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="map-preview group relative block min-h-[132px] overflow-hidden border-b border-rule lg:order-last lg:min-h-[340px] lg:border-b-0 lg:border-s"
        >
          <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-brand shadow-lg ring-4 ring-brand/15 transition-transform duration-300 group-hover:scale-110">
            <MapPinIcon className="h-6 w-6" />
          </span>
          <span className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-md transition-colors group-hover:bg-ink group-hover:text-white">
            {h.mapOpen}
            <ExternalLinkIcon className="h-3.5 w-3.5" />
          </span>
        </a>
        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <h2 id="home-visit" className="store-title">
              {h.visitTitle}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                status.open ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
              {statusText}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">{h.visitSubtitle}</p>
          <a href={MAPS_PLACE_URL} target="_blank" rel="noopener noreferrer" className="group mt-5 flex items-start gap-3">
            <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <span className="text-sm">
              <span className="block font-bold text-ink group-hover:text-brand" dir="ltr">
                {SITE.street}
              </span>
              <span className="block text-muted" dir="ltr">
                {SITE.city}, {SITE.country}
              </span>
            </span>
          </a>
          <dl className="mt-4 space-y-1.5 text-sm">
            {SITE.hours.map((slot, index) => (
              <div key={slot.days} className="flex items-center gap-3">
                <ClockIcon className={`h-5 w-5 shrink-0 text-brand ${index ? "invisible" : ""}`} />
                <dt className="text-muted">{h.hoursDays[index] ?? slot.days}</dt>
                <dd className="ms-auto font-semibold text-ink" dir="ltr">
                  {slot.time}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href={MAPS_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <MapPinIcon className="h-4 w-4" />
              {h.directions}
            </a>
            <a
              href={whatsappLink("Hi Swiss Technology, I'd like to visit the store.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              {copy.product.chatOnWhatsapp}
            </a>
            <a href={`tel:${SITE.phoneHref}`} className="btn btn-outline">
              <PhoneIcon className="h-4 w-4" />
              <span dir="ltr">{SITE.phone}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The About text at the bottom of the page; the rest opens with "Read more". */
function AboutText({ copy }: { copy: Copy }) {
  const t = copy.store;
  const [first, ...rest] = t.seoBody;
  return (
    <section className="container-page pt-10 sm:pt-14">
      <div className="rounded-lg bg-surface p-5 sm:p-10">
        <h2 className="text-lg font-bold text-ink sm:text-xl">{t.seoTitle}</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{first}</p>
        {rest.length > 0 && (
          <details className="group [&_summary::-webkit-details-marker]:hidden">
            <summary className="mt-3 inline-flex cursor-pointer list-none items-center gap-1 text-sm font-semibold text-brand hover:underline">
              <span className="group-open:hidden">{t.readMore}</span>
              <span className="hidden group-open:inline">{t.readLess}</span>
              <ChevronRightIcon className="h-4 w-4 rotate-90 transition-transform group-open:-rotate-90" />
            </summary>
            {rest.map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="mt-3 text-sm leading-relaxed text-ink-soft">
                {paragraph}
              </p>
            ))}
          </details>
        )}
      </div>
    </section>
  );
}
