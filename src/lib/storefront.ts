import type { ProductView } from "@/lib/queries";
import { CONDITIONS, inPriceBand, PRICE_BANDS, type PriceBandKey } from "@/lib/site";

export type BrandCount = { name: string; count: number };
export type BandSummary = { key: PriceBandKey; count: number; from: number | null };
export type GradeSummary = { condition: (typeof CONDITIONS)[number]; count: number };

export type HomeHighlights = {
  inStock: number;
  fromPrice: number | null;
  brands: BrandCount[];
  deals: ProductView[];
  bands: BandSummary[];
  grades: GradeSummary[];
};

function discount(product: ProductView): number {
  return product.oldPrice && product.oldPrice > product.price ? 1 - product.price / product.oldPrice : 0;
}

/**
 * Everything the home page's extra sections show, derived from the active
 * products it already loads — no further queries, and only real data.
 */
export function homeHighlights(products: ProductView[]): HomeHighlights {
  const brandCounts = new Map<string, number>();
  for (const product of products) brandCounts.set(product.brand, (brandCounts.get(product.brand) ?? 0) + 1);

  return {
    inStock: products.reduce((sum, product) => sum + product.stock, 0),
    fromPrice: products.length ? Math.min(...products.map((product) => product.price)) : null,
    brands: [...brandCounts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    deals: products
      .filter((product) => product.stock > 0 && discount(product) > 0)
      .sort((a, b) => discount(b) - discount(a))
      .slice(0, 4),
    bands: PRICE_BANDS.map((band) => {
      const prices = products.filter((product) => inPriceBand(product.price, band)).map((product) => product.price);
      return { key: band.key, count: prices.length, from: prices.length ? Math.min(...prices) : null };
    }),
    grades: CONDITIONS.map((condition) => ({
      condition,
      count: products.filter((product) => product.condition === condition).length,
    })),
  };
}

/** Battery health as a 0–100 number when the listing states a percentage ("92%", "Battery 88 %"). */
export function batteryPercent(battery: string | null | undefined): number | null {
  const match = battery?.match(/(\d{1,3})\s*%/);
  if (!match) return null;
  const value = Number(match[1]);
  return value >= 0 && value <= 100 ? value : null;
}
