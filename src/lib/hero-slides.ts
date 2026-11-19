/**
 * Which slides the home banner shows, in which order, and for how long.
 * Pure rules (no database, no React), so they can be tested on their own.
 *
 * The banner follows what the research on carousels advises:
 *  - at most 4 slides, and the first one is the one that matters most;
 *  - the first slide always has a photo (see `leadPhoto`), so the page's
 *    largest paint is settled by that photo and later slides never replace it;
 *  - a slide stays about as long as it takes to read it.
 */
import type { CampaignBanner } from "@/lib/banner-config";

export type ProductSlide = {
  kind: "product";
  key: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  /** Battery health as a percentage ("96%"), for phones and watches. */
  battery: string | null;
  image: string;
  /** Width ÷ height of the photo when known (see `heroPhotoFit`). */
  imageRatio?: number | null;
  /** Today's pick: shown first when no campaign is running. */
  pick?: boolean;
};

/** A campaign banner from Admin → Banners. */
export type CampaignSlide = { kind: "campaign"; key: string; imageRatio?: number | null } & Omit<CampaignBanner, "id">;

export type HeroSlide = ProductSlide | CampaignSlide;

/** The most slides the banner shows. */
export const HERO_MAX_SLIDES = 4;
/** Campaigns go first; at most this many, so a device always gets a turn. */
export const HERO_MAX_CAMPAIGNS = 3;

/** The shortest and longest a slide stays before the next one comes in. */
export const HERO_MIN_DWELL_MS = 6000;
export const HERO_MAX_DWELL_MS = 10000;

/** Nielsen Norman Group: people read about 3 words a second; a little more time takes in the photo and the price. */
export function dwellMs(words: number): number {
  const ms = Math.round((words / 3 + 3) * 1000);
  return Math.min(HERO_MAX_DWELL_MS, Math.max(HERO_MIN_DWELL_MS, ms));
}

export function wordCount(...parts: (string | null | undefined)[]): number {
  return parts.reduce<number>((sum, part) => sum + (part ? part.trim().split(/\s+/).filter(Boolean).length : 0), 0);
}

/** How long a slide stays: its text, plus a few words' worth for the brand, grade and price of a device. */
export function slideDwellMs(slide: HeroSlide): number {
  return slide.kind === "campaign"
    ? dwellMs(wordCount(slide.eyebrow, slide.title, slide.subtitle, slide.ctaLabel))
    : dwellMs(wordCount(slide.name) + 4);
}

/** The slide's identity in the banner's click and view counts. */
export function slideStatKey(slide: HeroSlide): string {
  return slide.kind === "campaign" ? `banner:${slide.key}` : `product:${slide.slug}`;
}

export type SlideProduct = {
  slug: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  featured: boolean;
  images: string[];
};

export function isSlideEligible(product: SlideProduct): boolean {
  return product.stock > 0 && product.images.length > 0;
}

/** How much a device is marked down, 0 to 1. */
export function markdown(product: Pick<SlideProduct, "price" | "oldPrice">): number {
  return product.oldPrice && product.oldPrice > product.price ? 1 - product.price / product.oldPrice : 0;
}

const UAE_OFFSET_MS = 4 * 60 * 60 * 1000;

/** Whole days since 1 Jan 1970 in UAE time, so the pick changes at midnight there. */
export function uaeDayNumber(now: Date): number {
  return Math.floor((now.getTime() + UAE_OFFSET_MS) / 86_400_000);
}

/** Devices ranked for the lead: the biggest mark-down first, then featured ones, then by address for a stable order. */
function rankedForLead<T extends SlideProduct>(products: T[]): T[] {
  return products
    .filter(isSlideEligible)
    .sort((a, b) => markdown(b) - markdown(a) || Number(b.featured) - Number(a.featured) || a.slug.localeCompare(b.slug));
}

/**
 * "Pick of the day" for the days no campaign runs: one of the five best
 * in-stock devices (biggest mark-down, featured first), a different one each
 * day in UAE time. Null when nothing can be shown.
 */
export function pickOfTheDay<T extends SlideProduct>(products: T[], now: Date = new Date()): T | null {
  const ranked = rankedForLead(products).slice(0, 5);
  if (ranked.length === 0) return null;
  return ranked[uaeDayNumber(now) % ranked.length];
}

/** A photo for a lead campaign that has none: the best-marked-down device's. */
export function leadPhoto<T extends SlideProduct>(products: T[]): string | null {
  return rankedForLead(products)[0]?.images[0] ?? null;
}

export type SlideChoice<C, T> = { type: "campaign"; item: C } | { type: "product"; item: T; pick: boolean };

/**
 * The slides, in order: live campaigns first (at most 3), or today's pick when
 * there are none; then featured devices; then the newest devices, up to 4 in
 * all. `products` is expected newest first.
 */
export function chooseSlides<C, T extends SlideProduct>(
  campaigns: C[],
  products: T[],
  now: Date = new Date(),
  max: number = HERO_MAX_SLIDES,
): SlideChoice<C, T>[] {
  const out: SlideChoice<C, T>[] = campaigns.slice(0, Math.min(HERO_MAX_CAMPAIGNS, max)).map((item) => ({ type: "campaign", item }));
  const used = new Set<string>();

  if (out.length === 0) {
    const pick = pickOfTheDay(products, now);
    if (pick) {
      out.push({ type: "product", item: pick, pick: true });
      used.add(pick.slug);
    }
  }

  const eligible = products.filter(isSlideEligible);
  const order = [...eligible.filter((product) => product.featured), ...eligible.filter((product) => !product.featured)];
  for (const product of order) {
    if (out.length >= max) break;
    if (used.has(product.slug)) continue;
    used.add(product.slug);
    out.push({ type: "product", item: product, pick: false });
  }
  return out.slice(0, max);
}
