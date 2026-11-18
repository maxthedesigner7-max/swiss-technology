import { describe, expect, it } from "vitest";
import catalog from "./fixtures/live-catalog.json";
import { looksLikeBot, STAMP_FIELD, TRAP_FIELD } from "@/lib/bot-check";
import { DEFAULT_CATEGORIES } from "@/lib/category-list";
import { ltr } from "@/lib/format";
import type { ProductView } from "@/lib/queries";
import { buildMenu } from "@/lib/store-menu";

const products = catalog as unknown as ProductView[];

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("looksLikeBot", () => {
  const now = 1_700_000_000_000;

  it("passes a person who took a few seconds", () => {
    expect(looksLikeBot(form({ name: "Sara", [TRAP_FIELD]: "", [STAMP_FIELD]: String(now - 9_000) }), now)).toBe(false);
  });

  it("catches a script that filled the hidden field", () => {
    expect(looksLikeBot(form({ [TRAP_FIELD]: "https://spam.example", [STAMP_FIELD]: String(now - 9_000) }), now)).toBe(true);
    expect(looksLikeBot(form({ [TRAP_FIELD]: "  x  " }), now)).toBe(true);
  });

  it("catches a form sent within a second and a half of appearing", () => {
    expect(looksLikeBot(form({ [STAMP_FIELD]: String(now - 300) }), now)).toBe(true);
    expect(looksLikeBot(form({ [STAMP_FIELD]: String(now - 1_499) }), now)).toBe(true);
    expect(looksLikeBot(form({ [STAMP_FIELD]: String(now - 1_600) }), now)).toBe(false);
  });

  it("does not hold a missing or unreadable stamp against anyone", () => {
    expect(looksLikeBot(form({ name: "Sara" }), now)).toBe(false);
    expect(looksLikeBot(form({ [STAMP_FIELD]: "" }), now)).toBe(false);
    expect(looksLikeBot(form({ [STAMP_FIELD]: "not a number" }), now)).toBe(false);
    expect(looksLikeBot(form({ [STAMP_FIELD]: "0" }), now)).toBe(false);
  });
});

describe("ltr", () => {
  it("wraps text in left-to-right isolates and changes nothing else", () => {
    const wrapped = ltr("+971 56 789 4691");
    expect(wrapped.codePointAt(0)).toBe(0x2066);
    expect(wrapped.codePointAt(wrapped.length - 1)).toBe(0x2069);
    expect(wrapped.slice(1, -1)).toBe("+971 56 789 4691");
    expect(wrapped.length).toBe("+971 56 789 4691".length + 2);
  });
});

describe("the category summary counts only devices that can be bought", () => {
  const menu = buildMenu(products, DEFAULT_CATEGORIES);
  const inStock = (key: string) => products.filter((product) => product.category === key && product.stock > 0);

  it("matches the shop's available counts, not the number of listings", () => {
    for (const category of menu) expect(category.count, category.key).toBe(inStock(category.key).length);
    expect(menu.find((category) => category.key === "smartwatches")?.count).toBe(1); // five listed, four sold
    expect(menu.reduce((sum, category) => sum + category.count, 0)).toBe(products.filter((product) => product.stock > 0).length);
  });

  it("prices, brands and grades follow the available devices", () => {
    for (const category of menu) {
      const items = inStock(category.key);
      expect(category.fromPrice, category.key).toBe(items.length ? Math.min(...items.map((product) => product.price)) : null);
      expect(category.brands.reduce((sum, brand) => sum + brand.count, 0)).toBe(items.length);
      expect(category.conditions.reduce((sum, entry) => sum + entry.count, 0)).toBe(items.length);
    }
  });

  it("shows a category with nothing left as empty rather than counting sold devices", () => {
    const sold = products.map((product) => (product.category === "ipad" ? { ...product, stock: 0 } : product));
    const ipad = buildMenu(sold, DEFAULT_CATEGORIES).find((category) => category.key === "ipad");
    expect(ipad?.count).toBe(0);
    expect(ipad?.fromPrice).toBeNull();
  });
});
