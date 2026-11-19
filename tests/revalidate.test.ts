import { describe, expect, it, vi } from "vitest";

// Mock next/cache before importing revalidateStorefront
const revalidatedPaths: string[] = [];
const revalidatedTags: string[] = [];

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn((path: string) => {
    revalidatedPaths.push(path);
  }),
  revalidateTag: vi.fn((tag: string) => {
    revalidatedTags.push(tag);
  }),
}));

import { revalidateStorefront } from "@/lib/revalidate";

describe("revalidateStorefront", () => {
  it("always invalidates both English and Arabic roots", () => {
    revalidatedPaths.length = 0;
    revalidateStorefront();

    expect(revalidatedPaths).toContain("/");
    expect(revalidatedPaths).toContain("/ar");
    expect(revalidatedPaths).toContain("/shop");
    expect(revalidatedPaths).toContain("/ar/shop");
    expect(revalidatedPaths).toContain("/admin");
    expect(revalidatedPaths).toContain("/admin/orders");
    expect(revalidatedPaths).toContain("/admin/inventory");
  });

  it("revalidates product detail paths in both English and Arabic", () => {
    revalidatedPaths.length = 0;
    revalidateStorefront({ slugs: ["iphone-15-pro", "macbook-air-m2"] });

    expect(revalidatedPaths).toContain("/products/iphone-15-pro");
    expect(revalidatedPaths).toContain("/ar/products/iphone-15-pro");
    expect(revalidatedPaths).toContain("/products/macbook-air-m2");
    expect(revalidatedPaths).toContain("/ar/products/macbook-air-m2");
  });

  it("revalidates checkout in both languages when checkout option is set", () => {
    revalidatedPaths.length = 0;
    revalidateStorefront({ checkout: true });

    expect(revalidatedPaths).toContain("/checkout");
    expect(revalidatedPaths).toContain("/ar/checkout");
    expect(revalidatedPaths).toContain("/cart");
    expect(revalidatedPaths).toContain("/ar/cart");
  });

  it("triggers cache tags for store menu and products", () => {
    revalidatedTags.length = 0;
    revalidateStorefront();

    expect(revalidatedTags).toContain("store-menu");
    expect(revalidatedTags).toContain("products");
  });
});
