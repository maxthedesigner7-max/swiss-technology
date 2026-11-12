import { cache } from "react";
import { getActiveSale, withSale } from "@/lib/banners";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/format";

export type ProductView = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  oldPrice: number | null;
  storage: string | null;
  color: string | null;
  battery: string | null;
  processor: string | null;
  ram: string | null;
  graphics: string | null;
  screen: string | null;
  description: string;
  features: string[];
  descriptionAr: string | null;
  featuresAr: string[];
  colorAr: string | null;
  batteryAr: string | null;
  images: string[];
  stock: number;
  status: string;
  featured: boolean;
  views: number;
  rating: number | null;
  reviewCount: number;
};

type RawProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  oldPrice: number | null;
  storage: string | null;
  color: string | null;
  battery: string | null;
  processor: string | null;
  ram: string | null;
  graphics: string | null;
  screen: string | null;
  description: string;
  features: string;
  descriptionAr: string | null;
  featuresAr: string | null;
  colorAr: string | null;
  batteryAr: string | null;
  images: string;
  stock: number;
  status: string;
  featured: boolean;
  views: number;
  rating: number | null;
  reviewCount: number;
};

/**
 * The only product columns the storefront may read. Whatever a query returns
 * can end up in the page source or the public API, so internal fields (cost
 * price, stock dates, unit tracking) are never selected.
 */
export const PUBLIC_PRODUCT_SELECT = {
  id: true,
  slug: true,
  name: true,
  brand: true,
  category: true,
  condition: true,
  price: true,
  oldPrice: true,
  storage: true,
  color: true,
  battery: true,
  processor: true,
  ram: true,
  graphics: true,
  screen: true,
  description: true,
  features: true,
  descriptionAr: true,
  featuresAr: true,
  colorAr: true,
  batteryAr: true,
  images: true,
  stock: true,
  status: true,
  featured: true,
  views: true,
  rating: true,
  reviewCount: true,
} as const;

function toView(p: RawProduct): ProductView {
  return {
    ...p,
    features: parseJsonArray(p.features),
    featuresAr: parseJsonArray(p.featuresAr),
    images: parseJsonArray(p.images),
  };
}

export function toProductView(p: RawProduct): ProductView {
  return toView(p);
}

/** Product views with any running store-wide sale applied (see Admin → Home banners). */
async function priced(rows: RawProduct[]): Promise<ProductView[]> {
  const sale = await getActiveSale();
  return rows.map((row) => withSale(toView(row), sale));
}

export { priced as toPricedProductViews };

/** Cached per request: the storefront layout (menu) and the page share one query. */
export const getAllActiveProducts = cache(async () => {
  const products = await prisma.product.findMany({
    select: PUBLIC_PRODUCT_SELECT,
    where: { status: "active" },
    orderBy: { createdAt: "desc" },
  });
  return priced(products);
});

/** Cached per request: the header, the page and the footer all show it. */
export const getInStockUnits = cache(async (): Promise<number> => {
  const result = await prisma.product.aggregate({
    _sum: { stock: true },
    where: { status: "active" },
  });
  return result._sum.stock ?? 0;
});

export async function getFeaturedProducts(limit = 3) {
  const featured = await prisma.product.findMany({
    select: PUBLIC_PRODUCT_SELECT,
    where: { status: "active", featured: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  if (featured.length >= limit) return priced(featured);

  const filler = await prisma.product.findMany({
    select: PUBLIC_PRODUCT_SELECT,
    where: { status: "active", id: { notIn: featured.map((p) => p.id) } },
    orderBy: { createdAt: "desc" },
    take: limit - featured.length,
  });
  return priced([...featured, ...filler]);
}

export async function getNewArrivals(limit = 8) {
  const products = await prisma.product.findMany({
    select: PUBLIC_PRODUCT_SELECT,
    where: { status: "active" },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return priced(products);
}

/** Cached per request: the page and its metadata share one lookup. */
export const getProductBySlug = cache(async (slug: string) => {
  const product = await prisma.product.findUnique({ where: { slug }, select: PUBLIC_PRODUCT_SELECT });
  // Drafts aren't published yet; sold listings stay reachable (shown as sold out).
  if (!product || product.status === "draft") return null;
  return withSale(toView(product), await getActiveSale());
});

export async function getRelatedProducts(category: string, excludeId: string, limit = 4) {
  const products = await prisma.product.findMany({
    select: PUBLIC_PRODUCT_SELECT,
    where: { status: "active", category, id: { not: excludeId } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return priced(products);
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const rows = await prisma.product.groupBy({
    by: ["category"],
    where: { status: "active" },
    _count: { _all: true },
  });
  const out: Record<string, number> = {};
  for (const row of rows) out[row.category] = row._count._all;
  return out;
}

export async function getStats() {
  const [products, active, sold, orders, open, messages, unread] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: "active" } }),
    prisma.product.count({ where: { status: "sold" } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ["pending", "reserved"] } } }),
    prisma.message.count(),
    prisma.message.count({ where: { read: false } }),
  ]);

  const revenue = await prisma.order.aggregate({
    _sum: { total: true },
    where: { status: { in: ["confirmed", "completed"] } },
  });

  return {
    products,
    active,
    sold,
    orders,
    open,
    reserved: open,
    messages,
    unread,
    revenue: revenue._sum.total ?? 0,
  };
}
