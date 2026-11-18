import Image from "@/components/image";
import Link from "next/link";
import { HeroBanner, type HeroSlide, type ProductSlide } from "@/components/hero-banner";
import { ArrowRightIcon, ChevronRightIcon, StoreIcon } from "@/components/icons";
import { batteryPercent } from "@/components/product-card";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { getLiveBanners } from "@/lib/banners";
import { imageRatio } from "@/lib/image-ratio";
import type { ProductView } from "@/lib/queries";
import { discountOf } from "@/lib/store-menu";

const MAX_SLIDES = 6;
const MIN_SLIDES = 3;
/** Campaigns go first; at most this many, so products still get a turn. */
const MAX_CAMPAIGNS = 4;

/**
 * Product slides: the products marked Featured in the admin (in stock, with a
 * photo). With fewer than three featured, the newest in-stock products fill in.
 */
export function heroSlides(products: ProductView[]): ProductSlide[] {
  const eligible = products.filter((product) => product.images.length > 0 && product.stock > 0);
  const featured = eligible.filter((product) => product.featured).slice(0, MAX_SLIDES);
  const picked =
    featured.length >= MIN_SLIDES
      ? featured
      : [...featured, ...eligible.filter((product) => !product.featured)].slice(0, Math.max(MIN_SLIDES, featured.length));
  return picked.map((product) => ({
    kind: "product" as const,
    key: product.slug,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.category,
    condition: product.condition,
    price: product.price,
    oldPrice: product.oldPrice,
    stock: product.stock,
    battery: batteryPercent(product.battery),
    image: product.images[0],
  }));
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/**
 * The top of the home page: the banner slider with two tiles that never
 * rotate beside it (under it on tablets), so the deals and "see it before you
 * pay" are always in view rather than waiting on slide three. Phones skip the
 * tiles: the price drops and the promises have their own sections lower down,
 * which leaves room for the categories on the first screen.
 */
export async function HomeHero({ locale, products }: { locale: Locale; products: ProductView[] }) {
  const copy = dictionaries[locale] as unknown as Copy;
  const campaigns: HeroSlide[] = (await getLiveBanners(locale))
    .slice(0, MAX_CAMPAIGNS)
    .map(({ id, ...banner }) => ({ kind: "campaign" as const, key: id, ...banner }));
  const picked: HeroSlide[] = [...campaigns, ...heroSlides(products)].slice(0, MAX_SLIDES);
  // Each photo's shape is read here, so the banner knows before it is drawn whether the photo fills its box.
  const slides: HeroSlide[] = await Promise.all(
    picked.map(async (slide) => ({ ...slide, imageRatio: slide.image ? await imageRatio(slide.image) : null })),
  );
  const t = copy.hero;
  const base = copy.base;

  const inStock = products.filter((product) => product.stock > 0);
  const deals = inStock.filter((product) => discountOf(product) > 0).sort((a, b) => discountOf(b) - discountOf(a));
  const topDiscount = deals.length ? Math.round(discountOf(deals[0]) * 100) : 0;
  const dealImage = deals.find((product) => product.images.length > 0)?.images[0] ?? null;

  const tile = "group relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-lg p-4 sm:min-h-[150px] sm:p-5";

  return (
    <section className="container-page pb-2 pt-3 sm:pb-3 sm:pt-4">
      {/* The page's main heading; the banner itself names each product. */}
      <h1 className="sr-only">
        {t.tagline} {t.taglineAccent}
      </h1>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px]">
        <HeroBanner slides={slides} />

        <div className="grid grid-cols-2 gap-3 max-sm:hidden sm:gap-4 lg:h-[380px] lg:grid-cols-1 lg:grid-rows-2">
          {deals.length > 0 ? (
            <Link
              prefetch={false}
              href={`${base}/shop?deals=1&sort=discount`}
              className={`${tile} bg-bar bg-[radial-gradient(120%_90%_at_0%_0%,rgb(255_255_255/0.2),transparent_55%),radial-gradient(90%_80%_at_100%_100%,rgb(0_0_0/0.28),transparent_60%)] text-white`}
            >
              {dealImage && (
                <span className="absolute -bottom-8 -end-8 hidden h-32 w-32 overflow-hidden rounded-full ring-4 ring-white/20 sm:block xl:h-36 xl:w-36">
                  <Image
                    src={dealImage}
                    alt=""
                    fill
                    sizes="144px"
                    className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-110"
                  />
                </span>
              )}
              <span className="relative">
                <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-white/75 rtl:tracking-normal">
                  {copy.store.dealsEyebrow}
                </span>
                <span className="mt-1 block text-xl font-extrabold leading-tight sm:text-2xl xl:text-[28px]">
                  {fill(copy.store.dealsUpTo, { n: topDiscount })}
                </span>
                <span className="mt-1 block text-xs text-white/80">{fill(t.dealsCount, { n: deals.length })}</span>
              </span>
              <span className="relative mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.12em] rtl:tracking-normal">
                {t.dealsCta}
                <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
              </span>
            </Link>
          ) : (
            <Link prefetch={false} href={`${base}/shop`} className={`${tile} bg-ink text-white`}>
              <span>
                <span className="block text-xl font-extrabold leading-tight sm:text-2xl">{t.stockTitle}</span>
                <span className="mt-1 block text-xs text-white/75">{fill(t.stockCount, { n: inStock.length })}</span>
              </span>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.12em] rtl:tracking-normal">
                {t.shopAll}
                <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
              </span>
            </Link>
          )}

          <Link
            prefetch={false}
            href={`${base}/shop`}
            className={`${tile} border border-rule bg-white bg-[radial-gradient(110%_80%_at_100%_0%,rgb(225_12_12/0.06),transparent_60%)] transition-colors hover:border-ink rtl:bg-[radial-gradient(110%_80%_at_0%_0%,rgb(225_12_12/0.06),transparent_60%)]`}
          >
            <span>
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand rtl:tracking-normal">
                <StoreIcon className="h-4 w-4" />
                {t.seeEyebrow}
              </span>
              <span className="mt-1.5 block text-base font-extrabold leading-snug text-ink sm:text-lg">{t.seeTitle}</span>
            </span>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand">
              {t.seeCta}
              <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
