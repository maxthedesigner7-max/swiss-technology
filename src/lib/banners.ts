import "server-only";

import { cache } from "react";
import { bannerTheme, type CampaignBanner } from "@/lib/banner-config";
import { prisma } from "@/lib/db";

export type { CampaignBanner } from "@/lib/banner-config";

/** Switched on and inside its dates. */
function liveWhere(now: Date) {
  return {
    active: true,
    AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
  };
}

/**
 * Banners switched on and inside their dates, in display order. Cached per
 * request. If the table can't be read (a deploy before its migration), the
 * slider just shows featured products.
 */
export const getLiveBanners = cache(async (locale: string): Promise<CampaignBanner[]> => {
  const now = new Date();
  try {
    const rows = await prisma.banner.findMany({
      where: liveWhere(now),
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    const ar = locale === "ar";
    const pick = (en: string | null, arabic: string | null) => (ar && arabic ? arabic : en) || null;
    const base = ar ? "/ar" : "";
    return rows.map((row) => ({
      id: row.id,
      eyebrow: pick(row.eyebrow, row.eyebrowAr),
      title: pick(row.title, row.titleAr) ?? row.title,
      subtitle: pick(row.subtitle, row.subtitleAr),
      ctaLabel: pick(row.ctaLabel, row.ctaLabelAr),
      // Storefront paths get the Arabic prefix; "/" alone is the home page.
      href: row.href.startsWith("/") ? (row.href === "/" ? base || "/" : `${base}${row.href}`) : row.href,
      image: row.image,
      theme: bannerTheme(row.theme),
      countdownTo: row.showCountdown && row.endsAt ? row.endsAt.toISOString() : null,
    }));
  } catch (error) {
    console.error("[banners] showing product slides only", error);
    return [];
  }
});

export type ActiveSale = { percent: number };

/**
 * The store-wide sale running right now: the biggest "% off" among the live
 * banners, or null. Cached per request; a missing table means no sale.
 */
export const getActiveSale = cache(async (): Promise<ActiveSale | null> => {
  try {
    const best = await prisma.banner.findFirst({
      where: { ...liveWhere(new Date()), salePercent: { gt: 0 } },
      orderBy: { salePercent: "desc" },
      select: { salePercent: true },
    });
    return best?.salePercent ? { percent: Math.min(best.salePercent, 90) } : null;
  } catch {
    return null;
  }
});

/** The sale price in whole dirhams. */
export function salePrice(price: number, percent: number): number {
  return Math.max(1, Math.round((price * (100 - percent)) / 100));
}

/**
 * A product as customers see and pay for it during a sale: in-stock listings
 * get the sale price, with the regular price (or an existing higher old
 * price) shown crossed out. Everything else is returned unchanged.
 */
export function withSale<T extends { price: number; oldPrice: number | null; stock: number }>(product: T, sale: ActiveSale | null): T {
  if (!sale || product.stock <= 0) return product;
  return {
    ...product,
    price: salePrice(product.price, sale.percent),
    oldPrice: product.oldPrice && product.oldPrice > product.price ? product.oldPrice : product.price,
  };
}
