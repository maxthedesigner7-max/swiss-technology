import { describe, expect, it } from "vitest";
import { isFocusedPage, isListingPage, plainPath, showsBottomBar } from "@/lib/chrome";

describe("page frames", () => {
  it("strips the Arabic prefix", () => {
    expect(plainPath("/ar/shop")).toBe("/shop");
    expect(plainPath("/ar")).toBe("/");
    expect(plainPath("/archive")).toBe("/archive");
    expect(plainPath("/")).toBe("/");
  });

  it("gives the cart and checkout a focused frame in both languages", () => {
    for (const path of ["/cart", "/checkout", "/ar/cart", "/ar/checkout"]) expect(isFocusedPage(path)).toBe(true);
    for (const path of ["/", "/shop", "/cart/extra", "/ar/cartoons", "/account"]) expect(isFocusedPage(path)).toBe(false);
  });

  it("knows the listing pages", () => {
    for (const path of ["/shop", "/category/iphone", "/ar/shop", "/ar/category/laptops"]) expect(isListingPage(path)).toBe(true);
    for (const path of ["/", "/products/iphone-15", "/shopping"]) expect(isListingPage(path)).toBe(false);
  });

  it("shows the bottom bar except on product, cart and checkout pages", () => {
    for (const path of ["/", "/shop", "/category/ipad", "/account", "/ar", "/ar/shop", "/about"]) expect(showsBottomBar(path)).toBe(true);
    for (const path of ["/products/iphone-15", "/ar/products/iphone-15", "/cart", "/checkout", "/ar/cart"]) expect(showsBottomBar(path)).toBe(false);
  });
});
