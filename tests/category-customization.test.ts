import { describe, expect, it } from "vitest";
import {
  CATEGORY_HOME_LIMIT_DEFAULT,
  CATEGORY_HOME_LIMIT_MAX,
  CATEGORY_HOME_LIMIT_MIN,
  categoryBadgeIn,
  categoryDescriptionIn,
  categoryKeyFromName,
  categoryLabelIn,
  clampCategoryHomeLimit,
  cleanCategoryIcon,
  cleanCategoryImage,
  DEFAULT_CATEGORIES,
  TECH_CATEGORY_PRESETS,
  type CategoryInfo,
} from "@/lib/category-list";
import { buildMenu } from "@/lib/store-menu";
import type { ProductView } from "@/lib/queries";
import catalog from "./fixtures/live-catalog.json";

const products = catalog as unknown as ProductView[];

describe("category customization helpers", () => {
  it("builds safe URL slugs from category names", () => {
    expect(categoryKeyFromName("Computer Accessories")).toBe("computer-accessories");
    expect(categoryKeyFromName("Chargers & Power!")).toBe("chargers-power");
    expect(categoryKeyFromName("  Mobile   Parts  ")).toBe("mobile-parts");
    expect(categoryKeyFromName("Café Audio")).toBe("cafe-audio");
  });

  it("validates curated icon keys and resets unknown ones to auto (null)", () => {
    expect(cleanCategoryIcon("")).toBeNull();
    expect(cleanCategoryIcon("charger")).toBe("charger");
    expect(cleanCategoryIcon("KEYBOARD")).toBe("keyboard");
    expect(cleanCategoryIcon("unknown-icon")).toBeNull();
  });

  it("accepts local uploads and https URLs for tile photos, rejecting unsafe schemes", () => {
    expect(cleanCategoryImage("/media/products/tile.webp")).toBe("/media/products/tile.webp");
    expect(cleanCategoryImage("https://cdn.example.com/tile.jpg")).toBe("https://cdn.example.com/tile.jpg");
    expect(cleanCategoryImage("http://cdn.example.com/tile.jpg")).toBeNull();
    expect(cleanCategoryImage("javascript:alert(1)")).toBeNull();
    expect(cleanCategoryImage("data:image/png;base64,AAA")).toBeNull();
    expect(cleanCategoryImage("//evil.example.com/a.png")).toBeNull();
  });

  it("clamps dedicated home section product limits", () => {
    expect(clampCategoryHomeLimit(undefined)).toBe(CATEGORY_HOME_LIMIT_DEFAULT);
    expect(clampCategoryHomeLimit("abc")).toBe(CATEGORY_HOME_LIMIT_DEFAULT);
    expect(clampCategoryHomeLimit(1)).toBe(CATEGORY_HOME_LIMIT_MIN);
    expect(clampCategoryHomeLimit(99)).toBe(CATEGORY_HOME_LIMIT_MAX);
    expect(clampCategoryHomeLimit("12")).toBe(12);
  });

  it("resolves localized labels, descriptions, and badges with English fallback", () => {
    const custom: CategoryInfo[] = [
      ...DEFAULT_CATEGORIES,
      {
        key: "chargers",
        name: "Chargers & Power",
        nameAr: "الشواحن والطاقة",
        icon: "charger",
        description: "Fast chargers and GaN adapters.",
        descriptionAr: null,
        badge: "New",
        badgeAr: "جديد",
        visible: true,
        showOnHome: true,
        showInFooter: true,
        showHomeSection: true,
        homeLimit: 8,
        image: null,
      },
    ];

    expect(categoryLabelIn(custom, "chargers", "en")).toBe("Chargers & Power");
    expect(categoryLabelIn(custom, "chargers", "ar")).toBe("الشواحن والطاقة");
    expect(categoryDescriptionIn(custom, "chargers", "en")).toBe("Fast chargers and GaN adapters.");
    expect(categoryDescriptionIn(custom, "chargers", "ar")).toBe("Fast chargers and GaN adapters.");
    expect(categoryBadgeIn(custom, "chargers", "en")).toBe("New");
    expect(categoryBadgeIn(custom, "chargers", "ar")).toBe("جديد");
  });

  it("passes category icon, badge, and description into buildMenu", () => {
    const custom: CategoryInfo[] = DEFAULT_CATEGORIES.map((entry) =>
      entry.key === "accessories"
        ? { ...entry, icon: "keyboard", badge: "Hot", description: "Tech gear", showHomeSection: true }
        : entry,
    );
    const menu = buildMenu(products, custom);
    const acc = menu.find((entry) => entry.key === "accessories");
    expect(acc?.icon).toBe("keyboard");
    expect(acc?.badge).toBe("Hot");
    expect(acc?.description).toBe("Tech gear");
  });

  it("includes tech store starter presets with valid slugs and icons", () => {
    expect(TECH_CATEGORY_PRESETS.length).toBeGreaterThanOrEqual(5);
    for (const preset of TECH_CATEGORY_PRESETS) {
      expect(categoryKeyFromName(preset.key)).toBe(preset.key);
      expect(cleanCategoryIcon(preset.icon)).toBe(preset.icon);
    }
  });
});
