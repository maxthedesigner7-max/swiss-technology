import type { CategoryInfo } from "@/lib/category-list";
import type { ProductView } from "@/lib/queries";
import { CONDITIONS, inPriceBand, PRICE_BANDS, type PriceBandKey } from "@/lib/site";

/**
 * A compact summary of the catalogue, grouped by category, for the header's
 * "Shop by Category" mega menu, the search box's suggestions and the home
 * page's category sections. Worked out in memory from the active products
 * the page already loads; only public listing fields end up in it.
 */

export type ProductLite = {
  slug: string;
  name: string;
  brand: string;
  price: number;
  oldPrice: number | null;
  image: string | null;
};

export type MenuCategory = {
  key: string;
  /** Optional custom icon key from Admin → Categories. */
  icon?: string | null;
  /** Optional short badge (English / Arabic). */
  badge?: string | null;
  badgeAr?: string | null;
  /** Optional custom description (English / Arabic). */
  description?: string | null;
  descriptionAr?: string | null;
  /** Devices in this category that can be bought. */
  count: number;
  /** Lowest price in the category, or null when it is empty. */
  fromPrice: number | null;
  /** The category's own photo, else the first listing photo. */
  image: string | null;
  brands: { name: string; count: number }[];
  conditions: { condition: string; count: number }[];
  bands: { key: PriceBandKey; count: number }[];
  /** A few listings to show off: featured first, then the newest. */
  picks: ProductLite[];
};

export function toLite(product: ProductView): ProductLite {
  return {
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    price: product.price,
    oldPrice: product.oldPrice,
    image: product.images[0] ?? null,
  };
}

/** How much a listing is marked down, 0–1. */
export function discountOf(product: { price: number; oldPrice: number | null }): number {
  return product.oldPrice && product.oldPrice > product.price ? 1 - product.price / product.oldPrice : 0;
}

/** Counts of each value, most common first (ties alphabetical). */
function tally(values: string[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const value of values) if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Featured in-stock listings with a photo first, then the rest of the in-stock ones (newest first). */
export function showcase(products: ProductView[], limit: number): ProductView[] {
  const ready = products.filter((product) => product.stock > 0);
  return [...ready.filter((product) => product.featured), ...ready.filter((product) => !product.featured)].slice(0, limit);
}

export function buildMenu(products: ProductView[], categories: CategoryInfo[]): MenuCategory[] {
  return categories
    .filter((category) => category.visible)
    .map((category) => {
      // Only devices that can be bought: the counts, prices and brands the menu shows must match what the shop lists.
      const items = products.filter((product) => product.category === category.key && product.stock > 0);
      return {
        key: category.key,
        icon: category.icon ?? null,
        badge: category.badge ?? null,
        badgeAr: category.badgeAr ?? null,
        description: category.description ?? null,
        descriptionAr: category.descriptionAr ?? null,
        count: items.length,
        fromPrice: items.length ? Math.min(...items.map((product) => product.price)) : null,
        image: category.image || items.find((product) => product.images.length > 0)?.images[0] || null,
        brands: tally(items.map((product) => product.brand)),
        conditions: CONDITIONS.map((condition) => ({
          condition,
          count: items.filter((product) => product.condition === condition).length,
        })).filter((entry) => entry.count > 0),
        bands: PRICE_BANDS.map((band) => ({
          key: band.key,
          count: items.filter((product) => inPriceBand(product.price, band)).length,
        })).filter((entry) => entry.count > 0),
        picks: showcase(items, 3).map(toLite),
      };
    });
}
