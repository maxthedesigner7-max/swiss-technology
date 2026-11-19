import { categoryHref } from "@/lib/category-list";
import type { ProductView } from "@/lib/queries";
import { CONDITIONS, inPriceBand, priceBand, PRICE_BANDS, type PriceBandKey } from "@/lib/site";
import { processorFamily, ramKey, ramSize } from "@/lib/pc-specs";
import { parseQuery, searchFilter, searchScore, type SearchContext } from "@/lib/search";
import { batteryPercent } from "@/lib/storefront";

/**
 * The shop's filters, modelled on the big UAE stores: multi-select brand,
 * condition, storage, processor, RAM and colour; price bands or a custom range; a battery
 * floor; in-stock and on-sale switches. Everything lives in the URL, so a
 * filtered page can be shared, bookmarked and opened without JavaScript.
 *
 * The catalogue is small (hundreds of devices), so filtering and the live
 * counts beside every option are worked out in memory from one query.
 */

// "relevance" (best match) is the default while a search is active, "newest" otherwise.
export const SHOP_SORTS = ["relevance", "newest", "price-asc", "price-desc", "popular", "discount"] as const;
export type ShopSort = (typeof SHOP_SORTS)[number];

export const BATTERY_FLOORS = [95, 90, 85, 80] as const;

export type ShopFilters = {
  category?: string;
  q?: string;
  sort: ShopSort;
  price?: PriceBandKey;
  min?: number;
  max?: number;
  brands: string[];
  conditions: string[];
  storage: string[];
  processors: string[];
  ram: string[];
  colors: string[];
  battery?: number;
  inStock: boolean;
  deals: boolean;
  page: number;
};

export type ShopSearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function many(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  return [...new Set(raw.split(",").map((item) => item.trim()).filter(Boolean))];
}

function amount(value: string | string[] | undefined): number | undefined {
  const parsed = Math.round(Number(one(value).replace(/[^\d.]/g, "")));
  return one(value) && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function parseShopParams(params: ShopSearchParams): ShopFilters {
  const sort = one(params.sort) as ShopSort;
  const price = one(params.price);
  const battery = Number(one(params.battery));
  let min = amount(params.min);
  let max = amount(params.max);
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];

  const rawPage = parseInt(one(params.page), 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  return {
    category: one(params.category) || undefined,
    q: one(params.q) || undefined,
    sort: SHOP_SORTS.includes(sort) ? sort : one(params.q) ? "relevance" : "newest",
    // A custom range replaces the preset bands.
    price: min === undefined && max === undefined && priceBand(price) ? (price as PriceBandKey) : undefined,
    min,
    max,
    brands: many(params.brand),
    conditions: many(params.condition).filter((c) => (CONDITIONS as readonly string[]).includes(c)),
    storage: many(params.storage).map((s) => storageKey(s) ?? s),
    processors: many(params.cpu).slice(0, 12),
    ram: many(params.ram).map((r) => ramKey(r) ?? r).slice(0, 12),
    colors: many(params.color),
    battery: (BATTERY_FLOORS as readonly number[]).includes(battery) ? battery : undefined,
    inStock: one(params.stock) === "1",
    deals: one(params.deals) === "1",
    page,
  };
}

export const PAGE_SIZE = 24;

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize = PAGE_SIZE,
): {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  from: number;
  to: number;
} {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const validPage = Math.min(Math.max(1, page), totalPages);
  const start = (validPage - 1) * pageSize;
  const end = Math.min(start + pageSize, total);
  return {
    items: items.slice(start, end),
    total,
    page: validPage,
    pageSize,
    totalPages,
    hasPrev: validPage > 1,
    hasNext: validPage < totalPages,
    from: total === 0 ? 0 : start + 1,
    to: end,
  };
}

/** The URL for a set of filters, in a stable order. */
export function shopHref(base: string, filters: ShopFilters): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  };
  set("category", filters.category);
  set("q", filters.q);
  set("brand", filters.brands.join(","));
  set("condition", filters.conditions.join(","));
  set("storage", filters.storage.join(","));
  set("cpu", filters.processors.join(","));
  set("ram", filters.ram.join(","));
  set("color", filters.colors.join(","));
  set("price", filters.price);
  set("min", filters.min);
  set("max", filters.max);
  set("battery", filters.battery);
  if (filters.inStock) params.set("stock", "1");
  if (filters.deals) params.set("deals", "1");
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  // The default sort is left out of the address: best match while searching, newest otherwise.
  const sort = !filters.q && filters.sort === "relevance" ? "newest" : filters.sort;
  if (sort !== (filters.q ? "relevance" : "newest")) params.set("sort", sort);
  const qs = params.toString();
  // A category with nothing else chosen has its own page.
  if (filters.category && qs === new URLSearchParams({ category: filters.category }).toString()) {
    return categoryHref(base, filters.category);
  }
  return qs ? `${base}/shop?${qs}` : `${base}/shop`;
}


/** Adds the value if it's missing, removes it if it's there. */
export function toggled(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** Everything except the category, search and sort — what "Clear all" removes. */
export function clearedFilters(filters: ShopFilters): ShopFilters {
  return {
    category: filters.category,
    sort: filters.sort,
    brands: [],
    conditions: [],
    storage: [],
    processors: [],
    ram: [],
    colors: [],
    inStock: false,
    deals: false,
    page: 1,
  };
}

export function activeFilterCount(filters: ShopFilters): number {
  return (
    filters.brands.length +
    filters.conditions.length +
    filters.storage.length +
    filters.processors.length +
    filters.ram.length +
    filters.colors.length +
    (filters.price || filters.min !== undefined || filters.max !== undefined ? 1 : 0) +
    (filters.battery ? 1 : 0) +
    (filters.inStock ? 1 : 0) +
    (filters.deals ? 1 : 0) +
    (filters.q ? 1 : 0)
  );
}

/* ---------------------------------------------------------------- */
/* Storage and colour normalisation                                  */
/* ---------------------------------------------------------------- */

/** "256 GB", "256gb" and "256GB" all become "256GB"; anything else is ignored. */
export function storageKey(storage: string | null | undefined): string | null {
  const match = storage?.replace(/\s+/g, "").toUpperCase().match(/^(\d+(?:\.\d+)?)(GB|TB)$/);
  return match ? `${Number(match[1])}${match[2]}` : null;
}

export function storageRank(key: string): number {
  const match = key.match(/^(\d+(?:\.\d+)?)(GB|TB)$/);
  return match ? Number(match[1]) * (match[2] === "TB" ? 1024 : 1) : Number.MAX_SAFE_INTEGER;
}

/**
 * Colour families for the swatch filter. Product colours use marketing names
 * ("Starlight", "Phantom Black"), so each name is matched to a family; the
 * first match wins, which is why the darker families come first.
 */
export const COLOR_FAMILIES = [
  { key: "black", hex: "#1f2023", match: /black|midnight|obsidian|charcoal|graphite|onyx/i },
  { key: "gray", hex: "#8e8e93", match: /gr[ae]y|slate/i },
  { key: "white", hex: "#f7f6f2", match: /white|starlight|cream|ivory|chalk/i },
  { key: "silver", hex: "#d4d6d9", match: /silver/i },
  { key: "titanium", hex: "#b7ada0", match: /titanium/i },
  { key: "blue", hex: "#3b6fd9", match: /blue|sierra|pacific|navy|teal/i },
  { key: "green", hex: "#3f8f5b", match: /green|emerald|alpine|mint|sage|lime/i },
  { key: "purple", hex: "#7b5ac7", match: /purple|lavender|violet|lilac/i },
  { key: "red", hex: "#d6342c", match: /red|coral|crimson/i },
  { key: "pink", hex: "#ec8fb4", match: /pink|rose/i },
  { key: "gold", hex: "#d8b464", match: /gold|yellow|champagne/i },
  { key: "orange", hex: "#ee7a2d", match: /orange/i },
] as const;

export type ColorFamilyKey = (typeof COLOR_FAMILIES)[number]["key"];

export function colorFamily(color: string | null | undefined): ColorFamilyKey | null {
  if (!color) return null;
  return COLOR_FAMILIES.find((family) => family.match.test(color))?.key ?? null;
}

/* ---------------------------------------------------------------- */
/* Matching, sorting and counts                                      */
/* ---------------------------------------------------------------- */

type Facet =
  | "category"
  | "price"
  | "brand"
  | "condition"
  | "storage"
  | "processor"
  | "ram"
  | "color"
  | "battery"
  | "stock"
  | "deals";

export function discountPercent(product: ProductView): number {
  return product.oldPrice && product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
}

/** The search box's test for one device, worked out once for a whole list (see `searchFilter`). */
function searchTest(all: ProductView[], f: ShopFilters, context?: SearchContext): (product: ProductView) => boolean {
  return f.q ? searchFilter(all, parseQuery(f.q), context) : () => true;
}

/** Whether a product passes every filter, ignoring `skip` (used for that facet's own counts). */
function matches(product: ProductView, f: ShopFilters, skip: Facet | undefined, passSearch: (product: ProductView) => boolean): boolean {
  if (skip !== "category" && f.category && product.category !== f.category) return false;
  if (!passSearch(product)) return false;
  if (skip !== "brand" && f.brands.length && !f.brands.includes(product.brand)) return false;
  if (skip !== "condition" && f.conditions.length && !f.conditions.includes(product.condition)) return false;
  if (skip !== "storage" && f.storage.length && !f.storage.includes(storageKey(product.storage) ?? "")) return false;
  if (skip !== "processor" && f.processors.length && !f.processors.includes(processorFamily(product.processor) ?? "")) {
    return false;
  }
  if (skip !== "ram" && f.ram.length && !f.ram.includes(ramKey(product.ram) ?? "")) return false;
  if (skip !== "color" && f.colors.length && !f.colors.includes(colorFamily(product.color) ?? "")) return false;
  if (skip !== "price") {
    const band = f.price ? priceBand(f.price) : undefined;
    if (band && !inPriceBand(product.price, band)) return false;
    if (f.min !== undefined && product.price < f.min) return false;
    if (f.max !== undefined && product.price > f.max) return false;
  }
  if (skip !== "battery" && f.battery && (batteryPercent(product.battery) ?? -1) < f.battery) return false;
  if (skip !== "stock" && f.inStock && product.stock <= 0) return false;
  if (skip !== "deals" && f.deals && discountPercent(product) <= 0) return false;
  return true;
}

/**
 * The products that pass every filter. With a search, the best matches come
 * first (devices equally good keep their incoming newest-first order), so the
 * default "newest" sort shows the most relevant results on top; any other sort
 * the shopper picks is applied afterwards by `sortProducts`.
 */
export function filterProducts(products: ProductView[], filters: ShopFilters, context?: SearchContext): ProductView[] {
  const passSearch = searchTest(products, filters, context);
  const kept = products.filter((product) => matches(product, filters, undefined, passSearch));
  // Best match first only when that is the chosen order; any other sort starts from newest first.
  if (!filters.q || filters.sort !== "relevance") return kept;
  const query = parseQuery(filters.q);
  return kept
    .map((product, position) => ({ product, position, score: searchScore(product, query, context) }))
    .sort((a, b) => b.score - a.score || a.position - b.position)
    .map((entry) => entry.product);
}

/** `products` arrive newest first (or best match first), so "newest" keeps their order. */
export function sortProducts(products: ProductView[], sort: ShopSort): ProductView[] {
  const sorted = [...products];
  if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
  else if (sort === "popular") sorted.sort((a, b) => b.views - a.views);
  else if (sort === "discount") sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
  return sorted;
}

/**
 * Splits results into devices that can be bought and sold-out ones, each
 * keeping the chosen sort. The shop lists sold devices last, under their own
 * heading, and counts only the available ones.
 */
export function splitByStock(products: ProductView[]): { available: ProductView[]; sold: ProductView[] } {
  return {
    available: products.filter((product) => product.stock > 0),
    sold: products.filter((product) => product.stock <= 0),
  };
}

export type FacetCount<K extends string = string> = { key: K; count: number };

export type ShopFacets = {
  categories: FacetCount[];
  brands: FacetCount[];
  conditions: FacetCount[];
  storage: FacetCount[];
  processors: FacetCount[];
  ram: FacetCount[];
  colors: FacetCount<ColorFamilyKey>[];
  priceBands: FacetCount<PriceBandKey>[];
  battery: FacetCount<string>[];
  inStock: number;
  deals: number;
  priceRange: { min: number; max: number } | null;
};

function tally(items: (string | null)[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) if (item) counts.set(item, (counts.get(item) ?? 0) + 1);
  return counts;
}

/**
 * The options to show and how many results each would give. Each facet is
 * counted with every other filter applied but not its own, as the big stores
 * do, so ticking a second brand shows how many that brand adds.
 */
export function buildFacets(all: ProductView[], f: ShopFilters, categoryKeys: string[], context?: SearchContext): ShopFacets {
  // Counts cover devices that can be bought, like the shop's heading; sold-out
  // listings are still shown, last, under "Recently sold".
  const passSearch = searchTest(all, f, context);
  const pool = (skip: Facet) => all.filter((product) => product.stock > 0 && matches(product, f, skip, passSearch));

  const categoryCounts = tally(pool("category").map((p) => p.category));
  const brandCounts = tally(pool("brand").map((p) => p.brand));
  const conditionCounts = tally(pool("condition").map((p) => p.condition));
  const storagePool = pool("storage");
  const storageCounts = tally(storagePool.map((p) => storageKey(p.storage)));
  const processorCounts = tally(pool("processor").map((p) => processorFamily(p.processor)));
  const ramCounts = tally(pool("ram").map((p) => ramKey(p.ram)));
  const colorCounts = tally(pool("color").map((p) => colorFamily(p.color)));
  const pricePool = pool("price");
  const batteryPool = pool("battery").map((p) => batteryPercent(p.battery));

  // Every option that exists anywhere in the catalogue stays listed (at 0 when
  // the other filters rule it out), so the panel doesn't jump around.
  const allBrands = [...new Set(all.map((p) => p.brand))];
  const allStorage = [...new Set(all.map((p) => storageKey(p.storage)).filter((s): s is string => Boolean(s)))];
  const allProcessors = [...new Set(all.map((p) => processorFamily(p.processor)).filter((s): s is string => Boolean(s)))];
  const allRam = [...new Set(all.map((p) => ramKey(p.ram)).filter((s): s is string => Boolean(s)))];
  const allColors = new Set(all.map((p) => colorFamily(p.color)).filter(Boolean));
  const prices = all.map((p) => p.price);

  return {
    categories: categoryKeys.map((key) => ({ key, count: categoryCounts.get(key) ?? 0 })),
    brands: allBrands
      .map((key) => ({ key, count: brandCounts.get(key) ?? 0 }))
      .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key)),
    conditions: CONDITIONS.map((key) => ({ key, count: conditionCounts.get(key) ?? 0 })),
    storage: allStorage
      .sort((a, b) => storageRank(a) - storageRank(b))
      .map((key) => ({ key, count: storageCounts.get(key) ?? 0 })),
    processors: allProcessors
      .map((key) => ({ key, count: processorCounts.get(key) ?? 0 }))
      .sort((a, b) => a.key.localeCompare(b.key, "en", { numeric: true })),
    ram: allRam.sort((a, b) => ramSize(a) - ramSize(b)).map((key) => ({ key, count: ramCounts.get(key) ?? 0 })),
    colors: COLOR_FAMILIES.filter((family) => allColors.has(family.key)).map((family) => ({
      key: family.key,
      count: colorCounts.get(family.key) ?? 0,
    })),
    priceBands: PRICE_BANDS.map((band) => ({
      key: band.key,
      count: pricePool.filter((p) => inPriceBand(p.price, band)).length,
    })),
    battery: BATTERY_FLOORS.map((floor) => ({
      key: String(floor),
      count: batteryPool.filter((value) => value !== null && value >= floor).length,
    })),
    inStock: pool("stock").filter((p) => p.stock > 0).length,
    deals: pool("deals").filter((p) => discountPercent(p) > 0).length,
    priceRange: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
  };
}
