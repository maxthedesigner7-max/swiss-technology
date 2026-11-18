import { describe, expect, it } from "vitest";
import catalog from "./fixtures/live-catalog.json";
import { DEFAULT_CATEGORIES } from "@/lib/category-list";
import type { ProductView } from "@/lib/queries";
import { matchesLabels, normalizeText, parseQuery, tokenize } from "@/lib/search";
import { buildFacets, filterProducts, parseShopParams, shopHref, sortProducts } from "@/lib/shop-filters";

/* A snapshot of the live catalogue's public listing fields (33 devices, 26 in stock). */
const products = catalog as unknown as ProductView[];
const context = { categories: DEFAULT_CATEGORIES };

function find(q: string, overrides: Partial<ReturnType<typeof parseShopParams>> = {}): string[] {
  const filters = { ...parseShopParams({ q }), ...overrides };
  return filterProducts(products, filters, context).map((product) => product.name);
}

describe("normalizeText", () => {
  it("makes Arabic spellings uniform", () => {
    expect(normalizeText("آيفون")).toBe(normalizeText("ايفون"));
    expect(normalizeText("أبل")).toBe("ابل");
    expect(normalizeText("ساعة ذكية")).toBe("ساعه ذكيه");
    expect(normalizeText("مَكْتَبَة")).toBe("مكتبه"); // diacritics dropped
  });

  it("turns Eastern Arabic digits into ordinary ones and drops accents", () => {
    expect(normalizeText("آيفون ١٥")).toBe("ايفون 15");
    expect(normalizeText("iPhone ۱۲")).toBe("iphone 12");
    expect(normalizeText("Café")).toBe("cafe");
  });

  it("keeps model names and decimals together when splitting into words", () => {
    expect(tokenize(normalizeText('iPad Pro 12.9" M2 256GB'))).toEqual(["ipad", "pro", "12.9", "m2", "256gb"]);
  });
});

describe("the searches that used to find nothing", () => {
  it("finds MacBooks for 'macbook m2'", () => {
    const found = find("macbook m2");
    expect(found).toContain('MacBook Air 13" M2 256GB');
    expect(found).toContain('MacBook Pro 14" M2 Pro 512GB');
    expect(found).not.toContain('MacBook Pro 16" M3 Pro 512GB');
  });

  it("finds the Galaxy for 'samsung s24'", () => {
    expect(find("samsung s24")).toEqual(["Samsung Galaxy S24 Ultra 512GB"]);
    expect(find("s24 ultra")).toEqual(["Samsung Galaxy S24 Ultra 512GB"]);
    expect(find("galaxy s24 ultra 512")).toEqual(["Samsung Galaxy S24 Ultra 512GB"]);
  });

  it("matches a size across fields: 'iphone 256gb' and 'ipad 64gb'", () => {
    const iphones = find("iphone 256gb");
    expect(iphones).toContain("iPhone 15 Pro Max 256GB");
    expect(iphones.every((name) => /iphone/i.test(name))).toBe(true);
    const ipads = find("ipad 64gb");
    expect(ipads).toEqual(expect.arrayContaining(["iPad mini 6th Gen 64GB", "iPad Air 5th Gen 64GB Wi-Fi", "iPad 10th Generation 64GB Wi-Fi"]));
    expect(ipads.every((name) => /ipad/i.test(name))).toBe(true);
  });

  it("does not mistake a size for a model: 'iphone 12' is the 12, not 128GB", () => {
    const found = find("iphone 12");
    expect(found).toContain("iPhone 12 Mini 64GB");
    expect(found).not.toContain("iPhone 13 128GB");
    expect(find("iphone 15")).toEqual(expect.arrayContaining(["iPhone 15 128GB", "iPhone 15 Pro Max 256GB"]));
    expect(find("iphone 15")).not.toContain("iPhone 14 Pro 256GB");
  });

  it("reads the 12.9 inch iPad from '12.9' and '12'", () => {
    expect(find("ipad 12.9")).toContain('iPad Pro 12.9" M2 256GB');
    expect(find("ipad pro 12")).toContain('iPad Pro 12.9" M2 256GB');
  });

  it("finds run-together and spaced spellings", () => {
    expect(find("macbook pro")).toEqual(expect.arrayContaining(['MacBook Pro 14" M2 Pro 512GB', 'MacBook Pro 16" M3 Pro 512GB']));
    expect(find("mac book")).toEqual(expect.arrayContaining(['MacBook Air 13" M2 256GB']));
    expect(find("i phone 15")).toContain("iPhone 15 128GB");
    expect(find("iphone15")).toContain("iPhone 15 128GB");
    expect(find("air pods")).toEqual(expect.arrayContaining(["AirPods Pro (2nd Gen, USB-C)"]));
    expect(find("apple watch")).toEqual(expect.arrayContaining(["Apple Watch Series 8 45mm"]));
  });
});

describe("Arabic search", () => {
  it("finds iPhones whichever way the word is spelled", () => {
    for (const q of ["ايفون", "آيفون", "أيفون", "الايفون"]) {
      const found = find(q);
      expect(found, q).toContain("iPhone 15 Pro Max 256GB");
      expect(found.filter((name) => /iphone/i.test(name)).length, q).toBeGreaterThanOrEqual(5);
    }
  });

  it("finds brands and device types", () => {
    expect(find("سامسونج")).toEqual(expect.arrayContaining(["Samsung Galaxy S24 Ultra 512GB"]));
    expect(find("ابل")).toEqual(expect.arrayContaining(["iPhone 15 Pro Max 256GB", "Apple Watch Series 8 45mm"]));
    expect(find("ماك بوك")).toEqual(expect.arrayContaining(['MacBook Air 13" M2 256GB']));
    expect(find("ايباد")).toEqual(expect.arrayContaining(["iPad mini 6th Gen 64GB"]));
    expect(find("لابتوب").slice(0, 6).every((name) => /macbook|dell|hp|lenovo/i.test(name))).toBe(true);
    expect(find("ساعة")).toEqual(expect.arrayContaining(["Apple Watch Series 8 45mm", "Samsung Galaxy Watch 6 Classic 47mm"]));
    expect(find("جوجل")).toEqual(expect.arrayContaining(["Google Pixel 8 128GB"]));
  });

  it("combines Arabic words with model numbers, in either digit style", () => {
    expect(find("ايفون 15")).toEqual(expect.arrayContaining(["iPhone 15 128GB", "iPhone 15 Pro Max 256GB"]));
    expect(find("آيفون ١٥")).toEqual(find("ايفون 15"));
    expect(find("سامسونج جالكسي")).toEqual(expect.arrayContaining(["Samsung Galaxy S24 Ultra 512GB"]));
  });
});

describe("typing slips", () => {
  it("forgives one wrong, missing or swapped letter in longer words", () => {
    expect(find("samsng")).toContain("Samsung Galaxy S24 Ultra 512GB");
    expect(find("macbok")).toEqual(expect.arrayContaining(['MacBook Air 13" M2 256GB']));
    expect(find("airpds")).toEqual(expect.arrayContaining(["AirPods Pro (2nd Gen, USB-C)"]));
    expect(find("ipone")).toEqual(expect.arrayContaining(["iPhone 15 128GB"]));
    expect(find("garmn")).toContain("Garmin Fenix 7");
  });

  it("never fuzzes model numbers, so S23 is not S24", () => {
    expect(find("s24")).toEqual(["Samsung Galaxy S24 Ultra 512GB"]);
    expect(find("galaxy s24")).not.toContain("Samsung Galaxy S23 Ultra 256GB");
  });

  it("finds nothing for nonsense", () => {
    expect(find("xyzzy")).toEqual([]);
    expect(find("iphone xyzzy")).toEqual([]);
  });

  it("ignores filler words and punctuation", () => {
    expect(find("the iphone, 15!")).toEqual(find("iphone 15"));
    expect(find("keyboard for ipad")).toEqual(expect.arrayContaining(["Apple Magic Keyboard for iPad Pro 12.9\""]));
  });
});

describe("ranking", () => {
  it("puts devices of the kind asked for before accessories that merely mention it", () => {
    const phones = find("phone");
    const firstAccessory = phones.findIndex((name) => /anker|pencil|magic keyboard/i.test(name));
    const lastPhone = Math.max(...phones.map((name, index) => (/iphone|pixel|galaxy s|oneplus|xiaomi/i.test(name) ? index : -1)));
    expect(lastPhone).toBeGreaterThanOrEqual(0);
    if (firstAccessory >= 0) expect(firstAccessory).toBeGreaterThan(lastPhone);
    expect(phones.slice(0, 5).every((name) => /iphone|pixel|galaxy|oneplus|xiaomi/i.test(name))).toBe(true);
  });

  it("ranks laptops above the power bank whose description mentions laptops", () => {
    const laptops = find("laptop");
    const powerBank = laptops.findIndex((name) => /power bank/i.test(name));
    expect(laptops.slice(0, 6)).toEqual(expect.arrayContaining(['MacBook Pro 14" M2 Pro 512GB']));
    if (powerBank >= 0) expect(powerBank).toBeGreaterThanOrEqual(6);
  });

  it("ranks real iPads above an iPad accessory", () => {
    const found = find("ipad");
    const keyboard = found.findIndex((name) => /magic keyboard/i.test(name));
    expect(keyboard).toBeGreaterThan(found.findIndex((name) => /^iPad mini/i.test(name)));
  });

  it("keeps newest-first order between equally good matches, and lets the shopper's own sort win", () => {
    const sameScore = find("iphone");
    const catalogueOrder = products.filter((product) => /iphone/i.test(product.name)).map((product) => product.name);
    expect(sameScore.slice(0, 3)).toEqual(catalogueOrder.slice(0, 3));
    const cheapest = sortProducts(filterProducts(products, parseShopParams({ q: "iphone", sort: "price-asc" }), context), "price-asc");
    const prices = cheapest.map((product) => product.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});

describe("sorting while searching", () => {
  it("defaults to best match with a search and to newest without one", () => {
    expect(parseShopParams({ q: "iphone" }).sort).toBe("relevance");
    expect(parseShopParams({}).sort).toBe("newest");
    expect(parseShopParams({ q: "iphone", sort: "newest" }).sort).toBe("newest");
    expect(parseShopParams({ q: "iphone", sort: "price-asc" }).sort).toBe("price-asc");
  });

  it("keeps the default sort out of the address, and the shopper's own choice in", () => {
    expect(shopHref("", parseShopParams({ q: "iphone" }))).toBe("/shop?q=iphone");
    expect(shopHref("", parseShopParams({ q: "iphone", sort: "newest" }))).toBe("/shop?q=iphone&sort=newest");
    expect(shopHref("", parseShopParams({ sort: "price-asc" }))).toBe("/shop?sort=price-asc");
    // best match means nothing without a search, so it is not written out
    expect(shopHref("", { ...parseShopParams({ q: "iphone" }), q: undefined })).toBe("/shop");
  });

  it("shows newest first when the shopper asks for it, even with a search", () => {
    const newest = filterProducts(products, parseShopParams({ q: "iphone", sort: "newest" }), context).map((product) => product.name);
    const catalogueOrder = products.filter((product) => /iphone/i.test(product.name)).map((product) => product.name);
    expect(newest).toEqual(catalogueOrder);
  });
});

describe("a mention in the description", () => {
  it("does not list a device when something matches by name, brand, category or specs", () => {
    expect(find("laptop").some((name) => /power bank/i.test(name))).toBe(false);
    expect(find("phone").some((name) => /power bank|pencil|keyboard/i.test(name))).toBe(false);
    const watches = find("ساعة");
    expect(watches.length).toBeGreaterThanOrEqual(4);
    expect(watches.every((name) => /watch|garmin/i.test(name))).toBe(true); // the MacBooks that mention the Apple Watch are out
  });

  it("is used when nothing else matches, so feature searches still work", () => {
    expect(find("bionic")).toEqual(expect.arrayContaining(["iPhone SE (3rd Gen) 64GB"]));
    expect(find("oled").length).toBeGreaterThan(0);
    expect(find("5g").length).toBeGreaterThan(0);
  });
});

describe("search inside the shop's filters and counts", () => {
  it("still narrows by category and counts only available devices in the facets", () => {
    const filters = parseShopParams({ q: "iphone", category: "iphone" });
    const found = filterProducts(products, filters, context);
    expect(found.every((product) => product.category === "iphone")).toBe(true);
    const facets = buildFacets(products, parseShopParams({ q: "iphone" }), DEFAULT_CATEGORIES.map((category) => category.key), context);
    const inStockIphones = products.filter((product) => product.category === "iphone" && product.stock > 0).length;
    expect(facets.categories.find((entry) => entry.key === "iphone")?.count).toBe(inStockIphones);
  });

  it("matches category and brand suggestions in both languages", () => {
    expect(matchesLabels(parseQuery("آيفون"), ["iPhone", "آيفون"])).toBe(true);
    expect(matchesLabels(parseQuery("لابتوب"), ["Laptops", "أجهزة لابتوب", "laptop"])).toBe(true);
    expect(matchesLabels(parseQuery("سامسونج"), ["Samsung"])).toBe(true);
    expect(matchesLabels(parseQuery("سامسونج"), ["Apple"])).toBe(false);
    expect(matchesLabels(parseQuery("phone"), ["Android Phones"])).toBe(true);
  });

  it("shows every device for a query that is only punctuation", () => {
    expect(find("- ! ?").length).toBe(products.length);
  });
});
