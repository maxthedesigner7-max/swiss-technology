import "server-only";

import { cache } from "react";
import { bannerTheme, type CampaignBanner } from "@/lib/banner-config";
import { prisma } from "@/lib/db";

export type { CampaignBanner } from "@/lib/banner-config";

/**
 * Banners switched on and inside their dates, in display order. Cached per
 * request. If the table can't be read (a deploy before its migration), the
 * slider just shows featured products.
 */
export const getLiveBanners = cache(async (locale: string): Promise<CampaignBanner[]> => {
  const now = new Date();
  try {
    const rows = await prisma.banner.findMany({
      where: {
        active: true,
        AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
      },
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
