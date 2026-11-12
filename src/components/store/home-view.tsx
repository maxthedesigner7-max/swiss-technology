import Image from "@/components/image";
import Link from "next/link";
import {
  AwardIcon,
  categoryIcon,
  ChevronRightIcon,
  ClockIcon,
  HeadsetIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StoreIcon,
  TagIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { FadeImage } from "@/components/store/fade-image";
import { HomeHero } from "@/components/home-hero";
import { ProductCard } from "@/components/product-card";
import { CollectionTabs, type Collection } from "@/components/store/collection-tabs";
import { Rail } from "@/components/store/rail";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { getCategories } from "@/lib/categories";
import { categoryLabelIn } from "@/lib/category-list";
import { formatAED } from "@/lib/format";
import { getAllActiveProducts, type ProductView } from "@/lib/queries";
import { CONDITION_STYLES, CONDITIONS, MAPS_DIRECTIONS_URL, MAPS_PLACE_URL, mapsEmbedUrl, SITE, whatsappLink } from "@/lib/site";
import { buildMenu, discountOf, showcase, type MenuCategory } from "@/lib/store-menu";

/*
 * The home page, laid out like a big UAE electronics retailer's: banner
 * slider, service pills, category story cards, tabbed product shelves,
 * per-category shelves, "for every day" category cards, a deals panel with
 * its shelf, featured brands, the store, a link directory and an About text.
 * Shared by the English and Arabic storefronts; everything shown is worked
 * out from the live catalogue.
 */

const SHELF = 12;
const USP_ICONS = [ShieldCheckIcon, AwardIcon, StoreIcon, HeadsetIcon];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** Cards only need the listing basics; leave the long text out of the page payload. */
function forCard(product: ProductView): ProductView {
  return { ...product, description: "", descriptionAr: null, features: [], featuresAr: [] };
}

/** A category's top brands, topped up with its condition grades so short lists still fill out. */
function quickLinks(copy: Copy, category: MenuCategory, limit: number): { href: string; label: string }[] {
  const shop = `${copy.base}/shop?category=${encodeURIComponent(category.key)}`;
  const brands = category.brands.map((brand) => ({ href: `${shop}&brand=${encodeURIComponent(brand.name)}`, label: brand.name }));
  const grades = category.conditions.map((entry) => ({
    href: `${shop}&condition=${encodeURIComponent(entry.condition)}`,
    label: copy.conditions[entry.condition as keyof typeof copy.conditions] ?? entry.condition,
  }));
  return [...brands, ...grades].slice(0, limit);
}

function inStockFirst(products: ProductView[]): ProductView[] {
  return [...products.filter((product) => product.stock > 0), ...products.filter((product) => product.stock <= 0)];
}

function SectionTitle({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2 className="store-title">{title}</h2>
      {href && linkLabel && (
        <Link prefetch={false} href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand hover:underline">
          {linkLabel}
          <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </Link>
      )}
    </div>
  );
}

/** The icon for a category, from its key and English name. */
function iconOf(categories: { key: string; name: string }[], key: string) {
  return categoryIcon(key, categories.find((category) => category.key === key)?.name ?? "");
}

export async function HomeView({ locale }: { locale: Locale }) {
  const copy = dictionaries[locale] as unknown as Copy;
  const t = copy.store;
  const base = copy.base;
  const [products, categories] = await Promise.all([getAllActiveProducts(), getCategories()]);
  const label = (key: string) => categoryLabelIn(categories, key, locale);
  const icon = (key: string) => iconOf(categories, key);
  const menu = buildMenu(products, categories);
  const onHome = new Set(categories.filter((category) => category.showOnHome).map((category) => category.key));
  const homeCategories = menu.filter((category) => category.count > 0 && onHome.has(category.key));

  const inStock = products.filter((product) => product.stock > 0);
  const deals = inStock.filter((product) => discountOf(product) > 0).sort((a, b) => discountOf(b) - discountOf(a));
  const topDiscount = deals.length ? Math.round(discountOf(deals[0]) * 100) : 0;

  const collections: Collection[] = [
    { key: "picks", label: t.tabs.picks, href: `${base}/shop`, products: showcase(products, SHELF) },
    { key: "deals", label: t.tabs.deals, href: `${base}/shop?deals=1&sort=discount`, products: deals.slice(0, SHELF) },
    { key: "newest", label: t.tabs.newest, href: `${base}/shop`, products: inStock.slice(0, SHELF) },
    {
      key: "popular",
      label: t.tabs.popular,
      href: `${base}/shop?sort=popular`,
      products: [...inStock].sort((a, b) => b.views - a.views).slice(0, SHELF),
    },
  ]
    .filter((collection) => collection.products.length > 0)
    .map((collection) => ({ ...collection, products: collection.products.map(forCard) }));

  // Category shelves: the categories with enough stock to fill a row.
  const shelves = homeCategories
    .filter((category) => category.count >= 2)
    .slice(0, 4)
    .map((category) => ({
      category,
      products: inStockFirst(products.filter((product) => product.category === category.key)).slice(0, SHELF).map(forCard),
    }));

  const brandTally = new Map<string, number>();
  for (const product of products) brandTally.set(product.brand, (brandTally.get(product.brand) ?? 0) + 1);
  const brands = [...brandTally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6);

  const shelf = (entry: (typeof shelves)[number]) => (
    <section key={entry.category.key} data-reveal className="container-page pt-12 sm:pt-14">
      <SectionTitle title={label(entry.category.key)} href={`${base}/shop?category=${entry.category.key}`} linkLabel={t.viewAll} />
      <Rail label={label(entry.category.key)} className="mt-6">
        {entry.products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </Rail>
    </section>
  );

  return (
    <>
      <HomeHero locale={locale} products={products} />

      <ServicePills copy={copy} />

      {homeCategories.length > 0 && <CategoryStories copy={copy} categories={homeCategories} label={label} icon={icon} />}

      <CollectionTabs collections={collections} />

      {shelves[0] && shelf(shelves[0])}

      {homeCategories.length > 0 && <EverydayGrid copy={copy} categories={homeCategories.slice(0, 6)} label={label} icon={icon} />}

      {deals.length > 0 && (
        <section data-reveal className="container-page pt-12 sm:pt-14">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)] lg:items-stretch">
            <div className="group relative flex min-h-[300px] flex-col justify-center overflow-hidden rounded-lg bg-bar bg-[radial-gradient(120%_90%_at_0%_0%,rgb(255_255_255/0.18),transparent_55%),radial-gradient(90%_80%_at_100%_100%,rgb(0_0_0/0.25),transparent_60%)] p-7 text-white sm:p-10">
              {deals[0].images[0] && (
                <div className="absolute -bottom-10 -end-10 hidden h-48 w-48 overflow-hidden rounded-full ring-8 ring-white/15 sm:block">
                  <Image src={deals[0].images[0]} alt="" fill sizes="224px" className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-110" />
                </div>
              )}
              <div className="relative max-w-sm">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/75 rtl:tracking-normal">{t.dealsEyebrow}</p>
                <h2 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{t.dealsTitle}</h2>
                <p className="mt-4 inline-block rounded-full bg-white px-4 py-1.5 text-lg font-extrabold text-brand">
                  {fill(t.dealsUpTo, { n: topDiscount })}
                </p>
                <p className="mt-4 max-w-[16rem] text-sm leading-relaxed text-white/85">{t.dealsBody}</p>
                <Link prefetch={false}
                  href={`${base}/shop?deals=1&sort=discount`}
                  className="group/cta mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ink shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)] transition hover:bg-white/90"
                >
                  {t.dealsCta}
                  <ChevronRightIcon className="h-4 w-4 transition-transform duration-300 group-hover/cta:translate-x-1 rtl:-scale-x-100 rtl:group-hover/cta:-translate-x-1" />
                </Link>
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex justify-end">
                <Link prefetch={false} href={`${base}/shop?deals=1&sort=discount`} className="group inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                  {t.viewAll}
                  <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
                </Link>
              </div>
              <Rail label={t.dealsTitle} variant="half" className="mt-4">
                {deals.slice(0, SHELF).map((product) => (
                  <ProductCard key={product.id} product={forCard(product)} />
                ))}
              </Rail>
            </div>
          </div>
        </section>
      )}

      {shelves.slice(1).map(shelf)}

      <GradeStrip copy={copy} products={products} />

      {brands.length > 0 && (
        <section data-reveal className="container-page pt-14 sm:pt-16">
          <h2 className="text-center text-2xl font-semibold text-ink sm:text-[28px]">{t.brandsTitle}</h2>
          <ul className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {brands.map(([name, count]) => (
              <li key={name}>
                <Link prefetch={false}
                  href={`${base}/shop?brand=${encodeURIComponent(name)}`}
                  className="lift group flex h-24 flex-col items-center justify-center rounded-lg border border-transparent transition-colors hover:border-rule hover:bg-white sm:h-28"
                >
                  <span className="text-xl font-black tracking-tight text-ink transition group-hover:text-brand sm:text-2xl" dir="ltr">
                    {name}
                  </span>
                  <span className="mt-1 text-xs text-faint">{fill(t.devices, { n: count })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <StoreVisit copy={copy} locale={locale} />

      <Directory copy={copy} categories={homeCategories.slice(0, 4)} label={label} icon={icon} />

      <AboutText copy={copy} />
    </>
  );
}

/* ------------------------------------------------------------------ */

/** The row of rounded "why us" pills; each shows its detail on hover or focus. */
function ServicePills({ copy }: { copy: Copy }) {
  const t = copy.store;
  return (
    <section aria-label={t.whyShop} className="container-page">
      <ul className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
        {t.usps.map((usp, index) => {
          const Icon = USP_ICONS[index] ?? ShieldCheckIcon;
          return (
            <li key={usp.title} className="group relative">
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-full border border-line bg-white py-1.5 pe-3.5 ps-1.5 text-[13px] font-bold text-ink transition hover:border-brand/50 hover:shadow-[0_0_0_3px_rgba(225,12,12,0.12)] focus-visible:border-brand/50"
                aria-describedby={`usp-${index}`}
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand text-white">
                  <Icon className="icon-nudge h-3.5 w-3.5" />
                </span>
                <span className="truncate">{usp.title}</span>
              </button>
              <span
                id={`usp-${index}`}
                role="tooltip"
                className="pointer-events-none absolute start-0 top-full z-20 mt-2 hidden w-full rounded-lg border border-line bg-white p-3 text-xs leading-relaxed text-ink-soft shadow-lg group-hover:block group-focus-within:block sm:start-1/2 sm:w-60 sm:-translate-x-1/2 sm:rtl:translate-x-1/2"
              >
                {usp.body}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Tall photo cards per category, scrolling sideways, each with a Shop now chip. */
function CategoryStories({
  copy,
  categories,
  label,
  icon,
}: {
  copy: Copy;
  categories: MenuCategory[];
  label: (key: string) => string;
  icon: (key: string) => ReturnType<typeof categoryIcon>;
}) {
  const t = copy.store;
  return (
    <section className="container-page pt-8 sm:pt-10">
      <Rail label={t.categories} variant="wide">
        {categories.map((category) => {
          const Icon = icon(category.key);
          return (
          <Link prefetch={false}
            key={category.key}
            href={`${copy.base}/shop?category=${category.key}`}
            className="lift group relative block aspect-[7/10] overflow-hidden rounded-xl bg-surface"
          >
            {category.image && (
              <FadeImage
                src={category.image}
                alt=""
                fill
                sizes="(max-width: 640px) 78vw, (max-width: 1024px) 33vw, 230px"
                className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.08]"
              />
            )}
            <span className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-black/70 via-black/30 to-transparent" aria-hidden="true" />
            <span className="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/20 text-white ring-1 ring-white/30 backdrop-blur transition-colors duration-300 group-hover:bg-white group-hover:text-brand">
              <Icon className="icon-nudge h-5 w-5" />
            </span>
            <span className="absolute inset-x-0 top-0 p-5 text-white">
              <span className="block pe-12 text-2xl font-extrabold leading-tight">{label(category.key)}</span>
              <span className="mt-1 block text-[13px] text-white/85">
                {fill(t.devices, { n: category.count })}
                {category.fromPrice !== null && <> · {fill(t.fromPrice, { price: formatAED(category.fromPrice) })}</>}
              </span>
            </span>
            <span className="absolute bottom-4 end-4 inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 text-[13px] font-semibold text-brand shadow transition-all duration-300 ease-[var(--ease-out)] group-hover:bg-brand group-hover:pe-1.5 group-hover:text-white">
              {t.shopNow}
              <ChevronRightIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
            </span>
          </Link>
          );
        })}
      </Rail>
    </section>
  );
}

/** "Tech for Every Day": a card per category with its top brands as underlined links. */
function EverydayGrid({
  copy,
  categories,
  label,
  icon,
}: {
  copy: Copy;
  categories: MenuCategory[];
  label: (key: string) => string;
  icon: (key: string) => ReturnType<typeof categoryIcon>;
}) {
  const t = copy.store;
  const base = copy.base;
  return (
    <section data-reveal className="container-page pt-14 sm:pt-16">
      <h2 className="text-center text-3xl font-bold text-ink sm:text-4xl">{t.dailyTitle}</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => {
          const Icon = icon(category.key);
          return (
          <div
            key={category.key}
            className="lift group relative grid min-h-[250px] grid-cols-2 overflow-hidden rounded-2xl bg-surface"
          >
            <div className="relative z-10 flex flex-col justify-center p-6">
              <span className="icon-tile icon-tile-fill mb-3 h-11 w-11">
                <Icon className="icon-nudge h-5 w-5" />
              </span>
              <h3 className="text-2xl font-extrabold leading-tight text-ink">{label(category.key)}</h3>
              <ul className="mt-3 space-y-1">
                {quickLinks(copy, category, 4).map((entry) => (
                  <li key={entry.href}>
                    <Link prefetch={false} href={entry.href} className="text-base text-muted underline underline-offset-4 hover:text-brand">
                      {entry.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link prefetch={false}
                href={`${base}/shop?category=${category.key}`}
                className="group mt-6 inline-flex items-center gap-1 text-base font-bold text-ink hover:text-brand"
              >
                {t.shopNow}
                <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
              </Link>
            </div>
            <div className="relative">
              {category.image && (
                <FadeImage
                  src={category.image}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 50vw, 220px"
                  className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.06]"
                />
              )}
            </div>
          </div>
          );
        })}
      </div>
    </section>
  );
}

/** The four condition grades, each a link into the shop. */
function GradeStrip({ copy, products }: { copy: Copy; products: ProductView[] }) {
  const t = copy.home;
  const level: Record<string, number> = { "Like New": 4, Excellent: 3, Good: 2, Fair: 1 };
  return (
    <section data-reveal className="container-page pt-14 sm:pt-16">
      <SectionTitle title={t.gradesTitle} />
      <p className="mt-1 text-sm text-muted">{t.gradesSubtitle}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CONDITIONS.map((condition) => {
          const count = products.filter((product) => product.condition === condition).length;
          const name = copy.conditions[condition] ?? condition;
          return (
            <Link prefetch={false}
              key={condition}
              href={`${copy.base}/shop?condition=${encodeURIComponent(condition)}`}
              className="lift group flex flex-col rounded-lg border border-rule bg-white p-4 transition-colors hover:border-ink"
            >
              <span className="flex items-center justify-between gap-3">
                <span className={`rounded-sm px-1.5 py-0.5 text-[11px] font-extrabold uppercase rtl:tracking-normal ${CONDITION_STYLES[condition]?.replace(/ring-1 ring-\S+/g, "") ?? ""}`}>
                  {name}
                </span>
                <span className="text-xs text-faint">{fill(t.gradeCount, { n: count })}</span>
              </span>
              <span className="mt-3 flex gap-1" aria-hidden="true">
                {[0, 1, 2, 3].map((step) => (
                  <span key={step} className={`h-1.5 flex-1 rounded-full ${step < (level[condition] ?? 0) ? "bg-ink" : "bg-line"}`} />
                ))}
              </span>
              <span className="mt-3 flex-1 text-sm text-ink-soft">{copy.grades[condition]}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                {fill(t.gradeBrowse, { grade: name })}
                <ChevronRightIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** Address, hours, actions and the map. */
function StoreVisit({ copy, locale }: { copy: Copy; locale: Locale }) {
  const t = copy.home;
  return (
    <section data-reveal className="container-page pt-14 sm:pt-16">
      <div className="grid overflow-hidden rounded-lg border border-rule lg:grid-cols-[1fr_1.2fr]">
        <div className="p-6 sm:p-8">
          <h2 className="store-title">{t.visitTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.visitSubtitle}</p>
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
                <dt className="text-muted">{t.hoursDays[index] ?? slot.days}</dt>
                <dd className="ms-auto font-semibold text-ink" dir="ltr">
                  {slot.time}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href={MAPS_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <MapPinIcon className="h-4 w-4" />
              {t.directions}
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
        <div className="relative min-h-[280px] border-t border-rule sm:min-h-[340px] lg:border-s lg:border-t-0">
          <iframe
            src={mapsEmbedUrl(locale)}
            title={`${SITE.name} — ${SITE.street}, ${SITE.city}`}
            className="absolute inset-0 h-full w-full"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}

/** Columns of shop links: each category's brands, prices, conditions and help. */
function Directory({
  copy,
  categories,
  label,
  icon,
}: {
  copy: Copy;
  categories: MenuCategory[];
  label: (key: string) => string;
  icon: (key: string) => ReturnType<typeof categoryIcon>;
}) {
  const t = copy.store;
  const base = copy.base;
  const priceCounts = new Map<string, number>();
  for (const category of categories) for (const band of category.bands) priceCounts.set(band.key, (priceCounts.get(band.key) ?? 0) + band.count);
  const link = "text-sm text-ink-soft hover:text-brand";

  return (
    <section className="container-page pt-14 sm:pt-16">
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {categories.map((category) => {
          const Icon = icon(category.key);
          return (
          <div key={category.key}>
            <h3 className="text-sm font-bold text-ink">
              <Link prefetch={false} href={`${base}/shop?category=${category.key}`} className="group inline-flex items-center gap-2 hover:text-brand">
                <Icon className="icon-nudge h-4 w-4 text-brand" />
                {label(category.key)}
              </Link>
            </h3>
            <ul className="mt-3 space-y-2.5">
              {quickLinks(copy, category, 5).map((entry) => (
                <li key={entry.href}>
                  <Link prefetch={false} href={entry.href} className={link}>
                    {entry.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          );
        })}
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <TagIcon className="h-4 w-4 text-brand" />
            {t.directoryPrice}
          </h3>
          <ul className="mt-3 space-y-2.5">
            {(Object.keys(copy.shop.priceBands) as (keyof typeof copy.shop.priceBands)[]).map((key) => (
              <li key={key}>
                <Link prefetch={false} href={`${base}/shop?price=${key}`} className={link}>
                  {copy.shop.priceBands[key]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <HeadsetIcon className="h-4 w-4 text-brand" />
            {t.directoryHelp}
          </h3>
          <ul className="mt-3 space-y-2.5">
            <li>
              <Link prefetch={false} href={`${base}/track`} className={link}>
                {copy.nav.track}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/bulk-orders`} className={link}>
                {t.bulkOrders}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/faq`} className={link}>
                {copy.footer.faq}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/contact`} className={link}>
                {copy.nav.contact}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href={`${base}/about`} className={link}>
                {copy.nav.about}
              </Link>
            </li>
          </ul>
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
    <section className="container-page pt-14 sm:pt-16">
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
