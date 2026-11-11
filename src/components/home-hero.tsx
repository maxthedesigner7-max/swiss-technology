import Image from "@/components/image";
import Link from "next/link";
import { CountUp } from "@/components/count-up";
import { HeroSpotlight, type HeroSlide } from "@/components/hero-spotlight";
import {
  ArrowRightIcon,
  MapPinIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StoreIcon,
  TruckIcon,
  UsersIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { dictionaries, type Locale } from "@/i18n/copy";
import { categoryLabelIn, type CategoryInfo } from "@/lib/category-list";
import { formatAED } from "@/lib/format";
import type { ProductView } from "@/lib/queries";
import { whatsappLink } from "@/lib/site";
import type { StoreSettings } from "@/lib/store-config";
import type { HomeHighlights } from "@/lib/storefront";

const MAX_SLIDES = 8;
const MIN_SLIDES = 3;

/**
 * Products for the spotlight: the ones marked Featured in the admin (in
 * stock, with a photo). With fewer than three featured, the newest in-stock
 * products fill it up.
 */
export function heroSlides(products: ProductView[]): HeroSlide[] {
  const eligible = products.filter((product) => product.images.length > 0 && product.stock > 0);
  const featured = eligible.filter((product) => product.featured).slice(0, MAX_SLIDES);
  const picked =
    featured.length >= MIN_SLIDES
      ? featured
      : [...featured, ...eligible.filter((product) => !product.featured)].slice(0, Math.max(MIN_SLIDES, featured.length));
  return picked.map((product) => ({
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.category,
    condition: product.condition,
    price: product.price,
    oldPrice: product.oldPrice,
    storage: product.storage,
    battery: product.battery,
    image: product.images[0],
    stock: product.stock,
  }));
}

const TILE = "rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-sm";

/**
 * The top of the home page as a bento grid: the value message with the main
 * buttons, trust points and live stats; the featured-product spotlight; and
 * three small tiles (best deal, categories, bulk orders).
 */
export function HomeHero({
  locale,
  products,
  highlights,
  settings,
  categories,
}: {
  locale: Locale;
  products: ProductView[];
  highlights: HomeHighlights;
  settings: StoreSettings;
  categories: CategoryInfo[];
}) {
  const copy = dictionaries[locale];
  const t = copy.hero;
  const base = copy.base;
  const slides = heroSlides(products);
  const deal = highlights.deals[0];
  const dealPercent = deal?.oldPrice ? Math.round((1 - deal.price / deal.oldPrice) * 100) : 0;

  const categoryCounts = new Map<string, number>();
  for (const product of products) categoryCounts.set(product.category, (categoryCounts.get(product.category) ?? 0) + 1);
  const topCategories = categories
    .filter((category) => category.visible && (categoryCounts.get(category.key) ?? 0) > 0)
    .slice(0, 5);

  const trust = [
    { icon: ShieldCheckIcon, label: t.trust.inspected },
    { icon: SparkleIcon, label: t.trust.warranty },
    settings.deliveryEnabled
      ? { icon: TruckIcon, label: settings.codEnabled ? `${t.trust.delivery} · ${t.trust.cod}` : t.trust.delivery }
      : { icon: StoreIcon, label: t.trust.pickup },
    { icon: WhatsAppIcon, label: t.trust.support },
  ];

  const stats = [
    { label: copy.home.statsInStock, value: highlights.inStock, live: true },
    { label: copy.home.statsBrands, value: highlights.brands.length },
    ...(highlights.fromPrice !== null ? [{ label: copy.home.statsFrom, value: highlights.fromPrice, unit: "AED" }] : []),
  ];

  return (
    <div className="grid grid-cols-1 gap-4 py-8 sm:py-10 lg:grid-cols-12 lg:gap-5 lg:py-12">
      {/* Value message ------------------------------------------------ */}
      <div className={`${TILE} animate-rise relative flex flex-col overflow-hidden p-6 sm:p-8 lg:col-span-5 lg:row-span-2`}>
        <div className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-brand/25 blur-3xl" aria-hidden="true" />
        <p className="relative inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-white/75">
          <MapPinIcon className="h-3.5 w-3.5" />
          {t.location}
        </p>
        <h1 className="relative mt-5 text-[2.15rem] font-bold leading-[1.06] tracking-tight [text-wrap:balance] sm:text-5xl lg:text-[2.6rem] xl:text-[3rem]">
          {t.tagline}{" "}
          <span className="bg-gradient-to-r from-[#ff5a4e] via-[#ff7a45] to-orange-300 bg-clip-text text-transparent rtl:bg-gradient-to-l">
            {t.taglineAccent}
          </span>
        </h1>
        <p className="relative mt-4 max-w-md text-base leading-relaxed text-white/65">{t.subtitle}</p>

        <div className="relative mt-6 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap">
          <Link href={`${base}/shop`} className="group btn bg-white text-ink hover:bg-white/90">
            {t.shopAll}
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
          </Link>
          <a href={whatsappLink(t.whatsappMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            {t.whatsapp}
          </a>
        </div>

        <ul className="relative mt-7 grid grid-cols-2 gap-x-4 gap-y-3">
          {trust.map((item, index) => (
            <li
              key={item.label}
              className="animate-rise flex items-start gap-2 text-[13px] leading-snug text-white/75"
              style={{ ["--delay" as string]: `${200 + index * 80}ms` }}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[0.07] text-[#ff8a7e] ring-1 ring-white/10">
                <item.icon className="h-3.5 w-3.5" />
              </span>
              <span className="pt-1">{item.label}</span>
            </li>
          ))}
        </ul>

        <dl className="relative mt-auto grid grid-cols-3 gap-2 pt-7">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse rounded-2xl border border-white/10 bg-black/20 px-3 py-3">
              <dt className="mt-1 flex items-center gap-1.5 text-[11px] leading-tight text-white/55">
                {"live" in stat && <span className="pulse-dot h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />}
                {stat.label}
              </dt>
              <dd className="whitespace-nowrap text-lg font-bold text-white sm:text-2xl" dir="ltr">
                {"unit" in stat && <span className="me-1 text-[0.6em] font-semibold text-white/60">{stat.unit}</span>}
                <CountUp value={stat.value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Spotlight ---------------------------------------------------- */}
      {slides.length > 0 && (
        <div className={`${TILE} beam-border animate-rise p-4 [--delay:120ms] sm:p-5 lg:col-span-7`}>
          <HeroSpotlight slides={slides} />
        </div>
      )}

      {/* Small tiles -------------------------------------------------- */}
      <div className={`grid grid-cols-2 gap-4 lg:gap-5 sm:grid-cols-3 ${slides.length > 0 ? "lg:col-span-7" : "lg:col-span-7 lg:row-span-2"}`}>
        {deal && (
          <Link
            href={`${base}/products/${deal.slug}`}
            className={`${TILE} animate-rise group relative flex flex-col overflow-hidden p-4 [--delay:220ms] transition hover:border-white/25 hover:bg-white/[0.07]`}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/50 rtl:tracking-normal">{t.dealEyebrow}</p>
            <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-black/30">
              {deal.images[0] && (
                <Image
                  src={deal.images[0]}
                  alt={deal.name}
                  fill
                  sizes="(max-width: 640px) 45vw, 220px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              {dealPercent > 0 && (
                <span className="badge absolute start-2 top-2 bg-brand text-white">{t.dealOff.replace("{percent}", String(dealPercent))}</span>
              )}
            </div>
            <p className="mt-3 line-clamp-2 text-sm font-semibold text-white" dir="auto">{deal.name}</p>
            <p className="mt-1 flex items-baseline gap-2 text-sm">
              <span className="font-bold text-white">{formatAED(deal.price)}</span>
              {deal.oldPrice && <span className="text-xs text-white/45 line-through">{formatAED(deal.oldPrice)}</span>}
            </p>
          </Link>
        )}

        <Link
          href={`${base}/bulk-orders`}
          className="animate-rise group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-brand/80 via-[#c2410c]/70 to-[#7c1d0b]/80 p-4 [--delay:280ms] transition hover:border-white/30"
        >
          <span className="pointer-events-none absolute -bottom-10 -end-10 h-32 w-32 rounded-full bg-white/15 blur-2xl transition-transform duration-500 group-hover:scale-125" aria-hidden="true" />
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 text-white">
            <UsersIcon className="h-4 w-4" />
          </span>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-white/70 rtl:tracking-normal">{t.bulkEyebrow}</p>
          <p className="mt-1 text-lg font-bold leading-tight text-white">{t.bulkTitle}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/75">{t.bulkBody}</p>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-white">
            {t.bulkCta}
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
          </span>
        </Link>

        {topCategories.length > 0 && (
          <div className={`${TILE} animate-rise col-span-2 flex flex-col p-4 [--delay:340ms] sm:col-span-1`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/50 rtl:tracking-normal">{t.categoriesEyebrow}</p>
            <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-1">
              {topCategories.map((category) => (
                <li key={category.key}>
                  <Link
                    href={`${base}/shop?category=${category.key}`}
                    prefetch={false}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white/85 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  >
                    <span className="truncate">{categoryLabelIn(categories, category.key, locale)}</span>
                    <span className="shrink-0 text-[11px] text-white/45 group-hover:text-white/70">
                      {categoryCounts.get(category.key) ?? 0}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={`${base}/shop`}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#ff9a8f] transition hover:text-white"
            >
              {t.categoriesAll}
              <ArrowRightIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
