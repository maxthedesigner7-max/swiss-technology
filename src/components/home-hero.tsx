import { HeroBanner, type HeroSlide } from "@/components/hero-banner";
import { dictionaries, type Locale } from "@/i18n/copy";
import type { ProductView } from "@/lib/queries";

const MAX_SLIDES = 6;
const MIN_SLIDES = 3;

/**
 * Banner slides: the products marked Featured in the admin (in stock, with a
 * photo). With fewer than three featured, the newest in-stock products fill in.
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
    image: product.images[0],
  }));
}

/** The top of the home page: a full-width product banner slider. */
export function HomeHero({ locale, products }: { locale: Locale; products: ProductView[] }) {
  const t = dictionaries[locale].hero;
  return (
    <>
      {/* The page's main heading; the banner itself names each product. */}
      <h1 className="sr-only">
        {t.tagline} {t.taglineAccent}
      </h1>
      <HeroBanner slides={heroSlides(products)} />
    </>
  );
}
