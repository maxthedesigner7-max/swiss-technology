import { containsText, prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/format";
import { priceBand } from "@/lib/site";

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

function toView(p: RawProduct): ProductView {
  return {
    ...p,
    features: parseJsonArray(p.features),
    featuresAr: parseJsonArray(p.featuresAr),
    images: parseJsonArray(p.images),
  };
}

export type ShopQuery = {
  category?: string;
  q?: string;
  sort?: string;
  condition?: string;
  price?: string;
};

export async function getShopProducts({ category, q, sort, condition, price }: ShopQuery) {
  const where: Record<string, unknown> = { status: "active" };

  if (category) where.category = category;
  if (condition) where.condition = condition;
  const band = priceBand(price);
  if (band) where.price = { gte: band.min, ...(band.max !== null ? { lte: band.max } : {}) };
  if (q) {
    where.OR = [
      { name: containsText(q) },
      { brand: containsText(q) },
      { description: containsText(q) },
      { color: containsText(q) },
      { storage: containsText(q) },
    ];
  }

  const orderBy =
    sort === "price-asc"
      ? { price: "asc" as const }
      : sort === "price-desc"
        ? { price: "desc" as const }
        : sort === "popular"
          ? { views: "desc" as const }
          : { createdAt: "desc" as const };

  const products = await prisma.product.findMany({ where, orderBy });
  return products.map(toView);
}

export async function getAllActiveProducts() {
  const products = await prisma.product.findMany({
    where: { status: "active" },
    orderBy: { createdAt: "desc" },
  });
  return products.map(toView);
}

export async function getInStockUnits(): Promise<number> {
  const result = await prisma.product.aggregate({
    _sum: { stock: true },
    where: { status: "active" },
  });
  return result._sum.stock ?? 0;
}

export async function getFeaturedProducts(limit = 3) {
  const featured = await prisma.product.findMany({
    where: { status: "active", featured: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  if (featured.length >= limit) return featured.map(toView);

  const filler = await prisma.product.findMany({
    where: { status: "active", id: { notIn: featured.map((p) => p.id) } },
    orderBy: { createdAt: "desc" },
    take: limit - featured.length,
  });
  return [...featured, ...filler].map(toView);
}

export async function getNewArrivals(limit = 8) {
  const products = await prisma.product.findMany({
    where: { status: "active" },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return products.map(toView);
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({ where: { slug } });
  return product ? toView(product) : null;
}

export async function getRelatedProducts(category: string, excludeId: string, limit = 4) {
  const products = await prisma.product.findMany({
    where: { status: "active", category, id: { not: excludeId } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return products.map(toView);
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
