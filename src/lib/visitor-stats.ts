import "server-only";

import { prisma } from "@/lib/db";

/** Day boundaries follow the store's clock (UAE, UTC+4, no daylight saving). */
const STORE_OFFSET_MS = 4 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

export const VISITOR_RANGES = [
  { key: "1", label: "Today", days: 1 },
  { key: "7", label: "7 days", days: 7 },
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
] as const;

export type VisitorRangeKey = (typeof VISITOR_RANGES)[number]["key"];

export function resolveVisitorRange(raw: string | undefined) {
  return VISITOR_RANGES.find((range) => range.key === raw) ?? VISITOR_RANGES[2];
}

function storeDayStart(date: Date): number {
  return Math.floor((date.getTime() + STORE_OFFSET_MS) / DAY_MS) * DAY_MS - STORE_OFFSET_MS;
}

function storeDayLabel(start: number, style: "short" | "long"): string {
  return new Intl.DateTimeFormat("en-AE", {
    timeZone: "Asia/Dubai",
    ...(style === "short" ? { day: "numeric", month: "short" } : { weekday: "short", day: "numeric", month: "short" }),
  }).format(new Date(start));
}

/** Friendly names for common sources; anything else shows its site name. */
function sourceName(source: string | null): string {
  if (!source) return "Direct / typed in";
  const s = source.toLowerCase();
  if (/(^|\.)google\./.test(s) || s === "google") return "Google";
  if (s.includes("bing")) return "Bing";
  if (s.includes("instagram") || s === "ig") return "Instagram";
  if (s.includes("facebook") || s === "fb" || s.startsWith("m.facebook") || s.startsWith("l.facebook")) return "Facebook";
  if (s.includes("whatsapp") || s === "wa.me") return "WhatsApp";
  if (s.includes("tiktok")) return "TikTok";
  if (s === "t.co" || s.includes("twitter") || s === "x.com") return "X (Twitter)";
  if (s.includes("snapchat")) return "Snapchat";
  if (s.includes("youtube")) return "YouTube";
  if (s.includes("dubizzle")) return "Dubizzle";
  if (s.includes("chatgpt") || s.includes("openai")) return "ChatGPT";
  return source;
}

type Count = { label: string; value: number; key?: string };

function topCounts(map: Map<string, number>, limit: number): Count[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, value]) => ({ label, value }));
}

function bump(map: Map<string, number>, key: string, by = 1) {
  map.set(key, (map.get(key) ?? 0) + by);
}

export async function getVisitorStats(days: number) {
  const now = new Date();
  const todayStart = storeDayStart(now);
  const start = new Date(todayStart - (days - 1) * DAY_MS);
  const previousStart = new Date(start.getTime() - days * DAY_MS);

  const [views, previousViews, liveRows, orders, products] = await Promise.all([
    prisma.pageView.findMany({
      where: { createdAt: { gte: start } },
      select: { visitor: true, path: true, product: true, landing: true, source: true, device: true, locale: true, createdAt: true },
      orderBy: { createdAt: "asc" },
      take: 300_000,
    }),
    prisma.pageView.findMany({
      where: { createdAt: { gte: previousStart, lt: start } },
      select: { visitor: true, createdAt: true },
      take: 300_000,
    }),
    prisma.pageView.findMany({
      where: { createdAt: { gte: new Date(now.getTime() - 5 * 60_000) } },
      select: { visitor: true },
      distinct: ["visitor"],
    }),
    prisma.order.count({ where: { createdAt: { gte: start }, status: { not: "cancelled" } } }),
    prisma.product.findMany({ select: { slug: true, name: true } }),
  ]);

  // Visitor ids reset daily, so "visitors" is the sum of each day's unique visitors.
  const dailyVisitors = (rows: { visitor: string; createdAt: Date }[]) => {
    const seen = new Set<string>();
    for (const row of rows) seen.add(`${storeDayStart(row.createdAt)}|${row.visitor}`);
    return seen.size;
  };

  const buckets = Array.from({ length: days }, (_, index) => {
    const dayStart = start.getTime() + index * DAY_MS;
    return { start: dayStart, visitors: new Set<string>(), views: 0 };
  });
  const pages = new Map<string, number>();
  const productViews = new Map<string, number>();
  const sources = new Map<string, number>();
  const devices = new Map<string, Set<string>>();
  const locales = new Map<string, Set<string>>();
  const visitorsWithTwoPlus = new Map<string, number>();

  for (const view of views) {
    const day = storeDayStart(view.createdAt);
    const bucket = buckets[Math.round((day - start.getTime()) / DAY_MS)];
    const id = `${day}|${view.visitor}`;
    if (bucket) {
      bucket.visitors.add(id);
      bucket.views += 1;
    }
    bump(pages, view.path);
    if (view.product) bump(productViews, view.product);
    if (view.landing) bump(sources, sourceName(view.source));
    if (!devices.has(view.device)) devices.set(view.device, new Set());
    devices.get(view.device)!.add(id);
    if (!locales.has(view.locale)) locales.set(view.locale, new Set());
    locales.get(view.locale)!.add(id);
    bump(visitorsWithTwoPlus, id);
  }

  const visitors = dailyVisitors(views);
  const previousVisitors = dailyVisitors(previousViews);
  const bounced = [...visitorsWithTwoPlus.values()].filter((count) => count === 1).length;
  const productName = new Map(products.map((product) => [product.slug, product.name]));
  const setSizes = (map: Map<string, Set<string>>) =>
    new Map([...map.entries()].map(([key, set]) => [key, set.size] as [string, number]));

  return {
    days,
    visitors,
    previousVisitors,
    views: views.length,
    previousViews: previousViews.length,
    liveNow: liveRows.length,
    pagesPerVisitor: visitors ? views.length / visitors : 0,
    bounceRate: visitors ? bounced / visitors : 0,
    orders,
    ordersPer100: visitors ? (orders / visitors) * 100 : 0,
    trend: buckets.map((bucket) => ({
      label: storeDayLabel(bucket.start, "long"),
      short: storeDayLabel(bucket.start, "short"),
      visitors: bucket.visitors.size,
      views: bucket.views,
    })),
    pages: topCounts(pages, 12),
    products: topCounts(productViews, 10).map((row) => ({
      ...row,
      key: row.label,
      label: productName.get(row.label) ?? row.label,
    })),
    sources: topCounts(sources, 10),
    devices: topCounts(setSizes(devices), 3),
    locales: topCounts(setSizes(locales), 2),
  };
}
