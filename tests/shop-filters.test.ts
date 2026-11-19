import { describe, expect, it } from "vitest";
import type { ProductView } from "@/lib/queries";
import {
  buildFacets,
  filterProducts,
  paginateItems,
  parseShopParams,
  shopHref,
  sortProducts,
  splitByStock,
} from "@/lib/shop-filters";

function product(id: string, overrides: Partial<ProductView> = {}): ProductView {
  return {
    id,
    slug: id,
    name: `Device ${id}`,
    brand: "Apple",
    category: "phones",
    condition: "Excellent",
    price: 1000,
    oldPrice: null,
    storage: null,
    color: null,
    battery: null,
    processor: null,
    ram: null,
    graphics: null,
    screen: null,
    description: "",
    features: [],
    descriptionAr: null,
    featuresAr: [],
    colorAr: null,
    batteryAr: null,
    images: [],
    stock: 1,
    status: "active",
    featured: false,
    views: 0,
    rating: null,
    reviewCount: 0,
    ...overrides,
  };
}

// Newest first, as the shop query returns them: the two newest are sold out.
const CATALOGUE = [
  product("watch-sold", { category: "watches", stock: 0, price: 900 }),
  product("phone-sold", { stock: 0, price: 3000, brand: "Samsung" }),
  product("phone-a", { price: 2000 }),
  product("laptop-a", { category: "laptops", price: 4000, oldPrice: 5000 }),
  product("phone-b", { price: 1500, stock: 2 }),
];

describe("shop: sold-out devices", () => {
  it("lists sold-out devices after every available one, keeping the chosen sort", () => {
    for (const sort of ["newest", "price-asc", "price-desc", "popular", "discount"] as const) {
      const { available, sold } = splitByStock(sortProducts(CATALOGUE, sort));
      expect(available.every((p) => p.stock > 0)).toBe(true);
      expect(sold.map((p) => p.id).sort()).toEqual(["phone-sold", "watch-sold"]);
    }
    const newest = splitByStock(sortProducts(CATALOGUE, "newest"));
    expect(newest.available.map((p) => p.id)).toEqual(["phone-a", "laptop-a", "phone-b"]);
    const cheapest = splitByStock(sortProducts(CATALOGUE, "price-asc"));
    expect(cheapest.available.map((p) => p.id)).toEqual(["phone-b", "phone-a", "laptop-a"]);
    expect(cheapest.sold.map((p) => p.id)).toEqual(["watch-sold", "phone-sold"]);
  });

  it("counts only devices that can be bought in the category chips and filters", () => {
    const filters = parseShopParams({});
    const facets = buildFacets(CATALOGUE, filters, ["phones", "laptops", "watches"]);
    expect(facets.categories).toEqual([
      { key: "phones", count: 2 },
      { key: "laptops", count: 1 },
      { key: "watches", count: 0 },
    ]);
    expect(facets.brands.find((b) => b.key === "Samsung")?.count).toBe(0);
    expect(facets.inStock).toBe(3);
    // The price range still spans every listing, sold ones included.
    expect(facets.priceRange).toEqual({ min: 900, max: 4000 });
  });

  it("still finds sold-out devices, so they can be shown under Recently sold", () => {
    const watches = filterProducts(CATALOGUE, parseShopParams({ category: "watches" }));
    expect(splitByStock(watches)).toEqual({ available: [], sold: [CATALOGUE[0]] });
  });
});

describe("category addresses", () => {
  it("gives a lone category its own page and keeps filtered views on the shop page", () => {
    const only = parseShopParams({ category: "iphone" });
    expect(shopHref("", only)).toBe("/category/iphone");
    expect(shopHref("/ar", only)).toBe("/ar/category/iphone");
    expect(shopHref("", parseShopParams({ category: "iphone", brand: "Apple" }))).toBe("/shop?category=iphone&brand=Apple");
    expect(shopHref("", parseShopParams({}))).toBe("/shop");
  });
});

describe("shop pagination", () => {
  it("parses page from query params with safe defaults", () => {
    expect(parseShopParams({}).page).toBe(1);
    expect(parseShopParams({ page: "3" }).page).toBe(3);
    expect(parseShopParams({ page: "-5" }).page).toBe(1);
    expect(parseShopParams({ page: "invalid" }).page).toBe(1);
  });

  it("includes page in shopHref only when greater than 1", () => {
    const p1 = parseShopParams({ page: "1", brand: "Apple" });
    expect(shopHref("", p1)).toBe("/shop?brand=Apple");

    const p2 = parseShopParams({ page: "2", brand: "Apple" });
    expect(shopHref("", p2)).toBe("/shop?brand=Apple&page=2");
  });

  it("paginates items array correctly", () => {
    const list = Array.from({ length: 50 }, (_, i) => ({ id: `p-${i + 1}` }));
    const page1 = paginateItems(list, 1, 20);
    expect(page1.items).toHaveLength(20);
    expect(page1.totalPages).toBe(3);
    expect(page1.hasPrev).toBe(false);
    expect(page1.hasNext).toBe(true);
    expect(page1.from).toBe(1);
    expect(page1.to).toBe(20);

    const page2 = paginateItems(list, 2, 20);
    expect(page2.items).toHaveLength(20);
    expect(page2.from).toBe(21);
    expect(page2.to).toBe(40);
    expect(page2.hasPrev).toBe(true);
    expect(page2.hasNext).toBe(true);

    const page3 = paginateItems(list, 3, 20);
    expect(page3.items).toHaveLength(10);
    expect(page3.from).toBe(41);
    expect(page3.to).toBe(50);
    expect(page3.hasPrev).toBe(true);
    expect(page3.hasNext).toBe(false);
  });
});
