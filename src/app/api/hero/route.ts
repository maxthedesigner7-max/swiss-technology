import { after, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { sanitizeHeroEvents, uaeDay } from "@/lib/hero-stats";
import { requestIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * Counts how often each home-banner slide was on screen ("v") and clicked
 * ("c"), for Admin → Banners. Sent by the banner with navigator.sendBeacon.
 * Anonymous: only a count per day, slide and kind of device is kept — no
 * cookie, no visitor id.
 */

const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|node-fetch|axios|go-http|java\//i;
const RETENTION_DAYS = 400;
const PER_IP_PER_MINUTE = 40;

const recent = new Map<string, { count: number; resetAt: number }>();

function allowed(ip: string): boolean {
  const now = Date.now();
  if (recent.size > 5000) {
    for (const [key, entry] of recent) if (entry.resetAt < now) recent.delete(key);
  }
  const entry = recent.get(ip);
  if (!entry || entry.resetAt < now) {
    recent.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= PER_IP_PER_MINUTE;
}

function deviceOf(userAgent: string): string {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(userAgent)) return "tablet";
  if (/mobi|iphone|ipod|android|phone/i.test(userAgent)) return "mobile";
  return "desktop";
}

/** Slides that exist (or don't), remembered for a few minutes so a burst of counts costs one lookup. */
const known = new Map<string, { real: boolean; until: number }>();

/** Only a banner or device that really exists is counted, so made-up names can't fill the table. */
async function isRealSlide(key: string): Promise<boolean> {
  const now = Date.now();
  const hit = known.get(key);
  if (hit && hit.until > now) return hit.real;
  const colon = key.indexOf(":");
  const id = key.slice(colon + 1);
  const real =
    key.startsWith("banner:")
      ? (await prisma.banner.count({ where: { id } })) > 0
      : (await prisma.product.count({ where: { slug: id } })) > 0;
  if (known.size > 2000) known.clear();
  known.set(key, { real, until: now + (real ? 10 * 60_000 : 60_000) });
  return real;
}

let writes = 0;

export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") ?? "";
  // Robots, and staff browsing their own shop, don't count.
  if (!userAgent || BOT_RE.test(userAgent) || request.cookies.has("swt_session")) {
    return new Response(null, { status: 204 });
  }
  if (!allowed(await requestIp())) return new Response(null, { status: 204 });

  let events: ReturnType<typeof sanitizeHeroEvents> = [];
  try {
    events = sanitizeHeroEvents(JSON.parse((await request.text()).slice(0, 4000)));
  } catch {
    return new Response(null, { status: 204 });
  }
  if (events.length === 0) return new Response(null, { status: 204 });

  const day = uaeDay();
  const device = deviceOf(userAgent);
  // Add the batch up first, so each slide is written once.
  const totals = new Map<string, { impressions: number; clicks: number }>();
  for (const event of events) {
    const total = totals.get(event.key) ?? { impressions: 0, clicks: 0 };
    if (event.e === "v") total.impressions += 1;
    else total.clicks += 1;
    totals.set(event.key, total);
  }

  after(async () => {
    try {
      for (const [slideKey, total] of totals) {
        if (!(await isRealSlide(slideKey))) continue;
        await prisma.heroStat.upsert({
          where: { day_slideKey_device: { day, slideKey, device } },
          create: { day, slideKey, device, impressions: total.impressions, clicks: total.clicks },
          update: { impressions: { increment: total.impressions }, clicks: { increment: total.clicks } },
        });
      }
      writes += 1;
      if (writes % 200 === 0) {
        const oldest = uaeDay(new Date(Date.now() - RETENTION_DAYS * 86_400_000));
        await prisma.heroStat.deleteMany({ where: { day: { lt: oldest } } }).catch(() => undefined);
      }
    } catch (error) {
      // A release that runs before its migration just doesn't store the counts.
      console.error("[hero] could not store counts", error);
    }
  });

  return new Response(null, { status: 204 });
}
