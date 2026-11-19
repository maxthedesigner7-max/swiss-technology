import { createHash } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { signingSecret } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { requestIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * Records one storefront page view for Admin → Visitors. Sent by the page
 * with navigator.sendBeacon. No cookies are set: the visitor id is a hash of
 * IP + browser + today's date, so it can't follow anyone across days.
 */

const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|node-fetch|axios|go-http|java\//i;
const RETENTION_DAYS = 400;
const PER_IP_PER_MINUTE = 60;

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

/** Only real storefront pages; private receipt links are stored without the reference. */
function cleanPath(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return null;
  const path = raw.split(/[?#]/)[0].slice(0, 200);
  if (/^\/(admin|api|_next|media)(\/|$)/.test(path)) return null;
  if (/^(\/ar)?\/order\//.test(path)) return path.startsWith("/ar") ? "/ar/order" : "/order";
  return path;
}

function cleanSource(raw: unknown, ownHost: string | null): string | null {
  if (typeof raw !== "string" || !raw) return null;
  const value = raw.trim().slice(0, 300);
  try {
    const host = new URL(value).hostname.replace(/^www\./, "").toLowerCase();
    if (!host || host === ownHost) return null;
    return host.slice(0, 80);
  } catch {
    // utm_source values are plain words
    const word = value.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 80);
    return word || null;
  }
}

let writes = 0;

type ViewEntry = {
  visitor: string;
  path: string;
  product: string | null;
  landing: boolean;
  source: string | null;
  device: string;
  locale: string;
};

const viewBuffer: ViewEntry[] = [];
let flushTimer: NodeJS.Timeout | null = null;

async function flushViews(): Promise<void> {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (viewBuffer.length === 0) return;
  const batch = viewBuffer.splice(0, viewBuffer.length);
  try {
    await prisma.pageView.createMany({ data: batch });
  } catch (error) {
    console.error("[track] batch view write failed", error);
  }
}

export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") ?? "";
  // Staff browsing their own shop shouldn't inflate the numbers.
  if (!userAgent || BOT_RE.test(userAgent) || request.cookies.has("swt_session")) {
    return new Response(null, { status: 204 });
  }

  const ip = await requestIp();
  if (!allowed(ip)) return new Response(null, { status: 204 });

  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse((await request.text()).slice(0, 2000));
  } catch {
    return new Response(null, { status: 204 });
  }

  const path = cleanPath(body.path);
  if (!path) return new Response(null, { status: 204 });

  const ownHost = (request.headers.get("host") ?? "").split(":")[0].replace(/^www\./, "").toLowerCase() || null;
  const landing = body.landing === true;
  const source = landing ? (cleanSource(body.utm, ownHost) ?? cleanSource(body.referrer, ownHost)) : null;
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256")
    .update(`${signingSecret()}\n${day}\n${ip}\n${userAgent}`)
    .digest("base64url")
    .slice(0, 16);
  const product = path.match(/^(?:\/ar)?\/products\/([^/]+)$/)?.[1]?.slice(0, 120) ?? null;

  after(async () => {
    viewBuffer.push({
      visitor,
      path,
      product,
      landing,
      source,
      device: deviceOf(userAgent),
      locale: path === "/ar" || path.startsWith("/ar/") ? "ar" : "en",
    });

    writes += 1;

    // Flush immediately if buffer reaches 20 entries, otherwise debounce 8s
    if (viewBuffer.length >= 20) {
      await flushViews();
    } else if (!flushTimer) {
      flushTimer = setTimeout(() => {
        void flushViews();
      }, 8000);
    }

    if (writes % 500 === 0) {
      await prisma.pageView
        .deleteMany({ where: { createdAt: { lt: new Date(Date.now() - RETENTION_DAYS * 86_400_000) } } })
        .catch(() => undefined);
    }
  });

  return new Response(null, { status: 204 });
}
