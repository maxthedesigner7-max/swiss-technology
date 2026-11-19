import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { getVisibleCategories } from "@/lib/categories";
import { SITE_URL } from "@/lib/seo";

// Built per request: the product list lives in the database, which isn't
// reachable while the app is being built.
export const dynamic = "force-dynamic";

// Public storefront pages. Cart, checkout and wishlist are per-visitor and stay out.
const PAGES = ["", "/shop", "/categories", "/about", "/faq", "/contact", "/bulk-orders", "/track", "/privacy", "/terms"];

/**
 * The English page and its Arabic twin, each listed on its own (as Google
 * asks for language versions) and each naming the other as its alternate.
 */
function entries(path: string, priority: number, lastModified?: Date): MetadataRoute.Sitemap {
  const en = `${SITE_URL}${path || "/"}`;
  const ar = `${SITE_URL}/ar${path}`;
  const alternates = { languages: { en, ar, "x-default": en } };
  return [
    { url: en, lastModified, priority, alternates },
    { url: ar, lastModified, priority, alternates },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await prisma.product.findMany({
    where: { status: "active" },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
  const categories = await getVisibleCategories();
  const latest = products[0]?.updatedAt ?? new Date();

  return [
    // Home and shop change whenever a listing does; the info pages have no reliable date.
    ...PAGES.flatMap((path) => entries(path, path === "" ? 1 : 0.6, path === "" || path === "/shop" ? latest : undefined)),
    ...categories.flatMap((category) => entries(`/category/${category.key}`, 0.7, latest)),
    ...products.flatMap((product) => entries(`/products/${product.slug}`, 0.8, product.updatedAt)),
  ];
}
