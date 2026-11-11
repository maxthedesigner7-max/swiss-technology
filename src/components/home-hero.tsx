import Link from "next/link";
import { HeroSlider, type HeroSlide } from "@/components/hero-slider";
import { ArrowRightIcon, MapPinIcon, WhatsAppIcon } from "@/components/icons";
import { HeroStats } from "@/components/storefront-sections";
import { dictionaries, type Locale } from "@/i18n/copy";
import type { ProductView } from "@/lib/queries";
import { whatsappLink } from "@/lib/site";

const MAX_SLIDES = 8;
const MIN_SLIDES = 3;

/**
 * Products for the hero slider: the ones marked Featured in the admin (in
 * stock, with a photo). With fewer than three featured, the newest in-stock
 * products fill up the slider.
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

/** The top of the home page: tagline, main buttons, the product slider and live stats. */
export function HomeHero({
  locale,
  products,
  highlights,
}: {
  locale: Locale;
  products: ProductView[];
  highlights: { inStock: number; brands: unknown[]; fromPrice: number | null };
}) {
  const copy = dictionaries[locale];
  const t = copy.hero;
  return (
    <div className="py-10 lg:py-14">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-white/75">
            <MapPinIcon className="h-3.5 w-3.5" />
            {t.location}
          </p>
          <h1 className="animate-rise mt-4 max-w-3xl text-3xl font-bold leading-[1.1] tracking-tight [--delay:80ms] sm:text-4xl">
            {t.tagline}{" "}
            <span className="bg-gradient-to-r from-[#ff5a4e] to-orange-400 bg-clip-text text-transparent rtl:bg-gradient-to-l">
              {t.taglineAccent}
            </span>
          </h1>
        </div>
        <div className="animate-rise flex flex-wrap items-center gap-3 [--delay:160ms]">
          <Link href={`${copy.base}/shop`} className="group btn bg-white text-ink hover:bg-white/90">
            {t.shopAll}
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
          </Link>
          <a href={whatsappLink(t.whatsappMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <WhatsAppIcon className="h-[18px] w-[18px]" />
            {t.whatsapp}
          </a>
        </div>
      </div>

      <div className="animate-rise mt-8 [--delay:220ms]">
        <HeroSlider slides={heroSlides(products)} />
      </div>

      <HeroStats
        locale={locale}
        inStock={highlights.inStock}
        brands={highlights.brands.length}
        fromPrice={highlights.fromPrice}
      />
    </div>
  );
}
