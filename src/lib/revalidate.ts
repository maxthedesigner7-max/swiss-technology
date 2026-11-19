import { revalidatePath, revalidateTag } from "next/cache";

export type RevalidateOptions = {
  /** Specific product slugs that changed */
  slugs?: string[];
  /** Whether to revalidate admin order pages (default: true) */
  orders?: boolean;
  /** Whether to revalidate admin inventory & product tables (default: true) */
  inventory?: boolean;
  /** Whether to revalidate admin discount lists */
  discounts?: boolean;
  /** Whether to revalidate checkout & cart pages in both languages */
  checkout?: boolean;
  /** Whether to revalidate root layouts in both languages */
  layout?: boolean;
};

/**
 * Unified revalidation helper for storefront and admin routes.
 * Ensures that both English and Arabic twins (/ and /ar, /shop and /ar/shop,
 * /products/[slug] and /ar/products/[slug]) are always synchronized.
 */
export function revalidateStorefront(options: RevalidateOptions = {}) {
  // Main storefront roots for both English and Arabic
  revalidatePath("/");
  revalidatePath("/ar");
  revalidatePath("/shop");
  revalidatePath("/ar/shop");

  if (options.layout) {
    revalidatePath("/", "layout");
    revalidatePath("/ar", "layout");
  }

  if (options.checkout) {
    revalidatePath("/checkout");
    revalidatePath("/ar/checkout");
    revalidatePath("/cart");
    revalidatePath("/ar/cart");
  }

  // Admin hubs that depend on changes
  revalidatePath("/admin");
  if (options.orders !== false) {
    revalidatePath("/admin/orders");
  }
  if (options.inventory !== false) {
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");
  }
  if (options.discounts) {
    revalidatePath("/admin/discounts");
  }

  // Individual product detail pages in both languages
  if (options.slugs && options.slugs.length > 0) {
    for (const slug of options.slugs) {
      if (!slug) continue;
      revalidatePath(`/products/${slug}`);
      revalidatePath(`/ar/products/${slug}`);
    }
  }

  try {
    revalidateTag("store-menu", { expire: 0 });
    revalidateTag("products", { expire: 0 });
  } catch {
    // revalidateTag requires request context; safe to ignore when called outside
  }
}
