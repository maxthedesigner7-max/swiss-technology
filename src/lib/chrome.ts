/**
 * Which pages get which frame around them. Used by the header, footer, bottom
 * bar and floating buttons so they all agree.
 */

/** The path without the Arabic prefix: "/ar/shop" → "/shop", "/ar" → "/". */
export function plainPath(pathname: string): string {
  return pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
}

/** Cart and checkout: a slim header and footer, nothing to pull the shopper away from the order. */
export function isFocusedPage(pathname: string): boolean {
  const path = plainPath(pathname);
  return path === "/cart" || path === "/checkout";
}

/** The shop and its category pages, where the first device should start as high as it can. */
export function isListingPage(pathname: string): boolean {
  const path = plainPath(pathname);
  return /^\/(shop|category)(\/|$)/.test(path);
}

/**
 * The phone bottom bar shows everywhere except product pages (they have a
 * sticky Add to cart bar), the cart and checkout (focused pages).
 */
export function showsBottomBar(pathname: string): boolean {
  return !isFocusedPage(pathname) && !plainPath(pathname).startsWith("/products/");
}
