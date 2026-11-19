import Image from "@/components/image";
import Link from "next/link";
import { HeroBanner } from "@/components/hero-banner";
import { ArrowRightIcon, ChevronRightIcon, SparkleIcon, StoreIcon } from "@/components/icons";
import { batteryPercent, Price } from "@/components/product-card";
import { dictionaries, type Copy, type Locale } from "@/i18n/copy";
import { getLiveBanners } from "@/lib/banners";
import { chooseSlides, HERO_MAX_SLIDES, leadPhoto, type CampaignSlide, type HeroSlide, type ProductSlide } from "@/lib/hero-slides";
import { imageRatio } from "@/lib/image-ratio";
import type { ProductView } from "@/lib/queries";

function productSlide(product: ProductView, pick: boolean): ProductSlide {
  return {
    kind: "product",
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
    pick,
  };
}

/**
 * The banner's slides, at most four (see `chooseSlides`): live campaigns
 * first, or today's pick of the day when none is running, then featured
 * devices, then the newest. The first slide always has a photo (a campaign
 * without one borrows the best-reduced device's), so the page's largest paint
 * is settled by that photo and later slides never replace it.
 */
export async function heroSlides(locale: Locale, products: ProductView[]): Promise<HeroSlide[]> {
  const campaigns: CampaignSlide[] = (await getLiveBanners(locale)).map(({ id, ...banner }) => ({ kind: "campaign" as const, key: id, ...banner }));
  const chosen = chooseSlides(campaigns, products, new Date(), HERO_MAX_SLIDES).map<HeroSlide>((choice) =>
    choice.type === "campaign" ? choice.item : productSlide(choice.item, choice.pick),
  );
  const lead = chosen[0];
  if (lead?.kind === "campaign" && !lead.image) {
    const photo = leadPhoto(products);
    if (photo) chosen[0] = { ...lead, image: photo };
  }
  // Each photo's shape is read here, so the banner knows before it is drawn whether the photo fills its box.
  return Promise.all(chosen.map(async (slide) => ({ ...slide, imageRatio: slide.image ? await imageRatio(slide.image) : null })));
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/**
 * The top of the home page: the banner slider with two tiles that never
 * rotate beside it (under it on tablets): the newest devices, and "see it
 * before you pay". The price drops are not repeated here, since they have their
 * own big panel lower down. Phones skip the tiles, which leaves room for the
 * categories on the first screen.
 */
export async function HomeHero({ locale, products }: { locale: Locale; products: ProductView[] }) {
  const copy = dictionaries[locale] as unknown as Copy;
  const slides = await heroSlides(locale, products);
  const t = copy.hero;
  const base = copy.base;

  const inStock = products.filter((product) => product.stock > 0);
  // The newest devices (the catalogue arrives newest first). The price drops have their own big panel lower down.
  const newest = inStock.filter((product) => product.images.length > 0).slice(0, 3);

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
          {newest.length > 0 ? (
            <div className={`${tile} border border-rule bg-white`}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand rtl:tracking-normal">
                  <SparkleIcon className="h-4 w-4" />
                  {t.newEyebrow}
                </span>
                <Link prefetch={false} href={`${base}/shop`} className="text-xs font-bold text-brand hover:underline">
                  {copy.store.viewAll}
                </Link>
              </div>
              <ul className="mt-2 space-y-1.5">
                {newest.map((product) => (
                  <li key={product.slug}>
                    <Link prefetch={false} href={`${base}/products/${product.slug}`} className="group/new flex items-center gap-2.5 rounded-md py-0.5 transition-colors hover:bg-surface">
                      <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md bg-surface">
                        <Image src={product.images[0]} alt="" fill sizes="32px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink group-hover/new:text-brand" dir="auto">
                        {product.name}
                      </span>
                      <Price value={product.price} className="shrink-0 text-xs font-bold text-ink" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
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
