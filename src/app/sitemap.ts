import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

// Built per request: the product list lives in the database, which isn't
// reachable while the app is being built.
export const dynamic = "force-dynamic";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

// Public storefront pages. Cart, checkout and wishlist are per-visitor and stay out.
const PAGES = ["", "/shop", "/about", "/faq", "/contact", "/bulk-orders", "/track", "/privacy", "/terms"];

/** One entry per English page, with its Arabic twin as the alternate. */
function entry(path: string, priority: number, lastModified?: Date): MetadataRoute.Sitemap[number] {
  return {
    url: `${BASE}${path || "/"}`,
    lastModified,
    priority,
    alternates: { languages: { en: `${BASE}${path || "/"}`, ar: `${BASE}/ar${path}` } },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await prisma.product.findMany({
    where: { status: "active" },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
  const latest = products[0]?.updatedAt ?? new Date();

  return [
    // Home and shop change whenever a listing does; the info pages have no reliable date.
    ...PAGES.map((path) => entry(path, path === "" ? 1 : 0.6, path === "" || path === "/shop" ? latest : undefined)),
    ...products.map((product) => entry(`/products/${product.slug}`, 0.8, product.updatedAt)),
  ];
}
