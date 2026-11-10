import "server-only";

import { headers } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/db";

// Search engines, link previews and uptime checks aren't shoppers, so they
// don't count towards a listing's views (and the shop's "Popular" sort).
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|curl|wget|python|monitor/i;

/** Counts a product page view once the page has been sent, so it never slows the page down. */
export async function countProductView(slug: string): Promise<void> {
  const store = await headers();
  if (store.get("next-router-prefetch") || store.get("purpose") === "prefetch") return;
  if (BOT_RE.test(store.get("user-agent") ?? "")) return;
  after(() =>
    prisma.product.update({ where: { slug }, data: { views: { increment: 1 } } }).then(
      () => undefined,
      () => undefined,
    ),
  );
}
