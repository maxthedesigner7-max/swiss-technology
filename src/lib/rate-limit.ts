import "server-only";

import { BlockList, isIP } from "node:net";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

/**
 * Throttling counters for login attempts, public forms and coupon previews.
 *
 * The counters live in the database rather than in memory: the server action
 * runtime does not share module state between invocations, and a shared store
 * is also what you want once the app runs on more than one instance.
 */

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

let sweeps = 0;

async function sweepExpired(): Promise<void> {
  sweeps += 1;
  if (sweeps % 50 !== 0) return;
  await prisma.rateLimitBucket
    .deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 60 * 60 * 1000) } } })
    .catch(() => undefined);
}

export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);

  await sweepExpired();

  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });

  if (!existing || existing.resetAt <= now) {
    await prisma.rateLimitBucket.upsert({
      where: { key },
      create: { key, hits: 1, resetAt },
      update: { hits: 1, resetAt },
    });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
  }

  // Claim a slot only while the bucket is still under the limit.
  const claimed = await prisma.rateLimitBucket.updateMany({
    where: { key, resetAt: { gt: now }, hits: { lt: limit } },
    data: { hits: { increment: 1 } },
  });

  if (claimed.count === 1) {
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
  }

  const blocked = await prisma.rateLimitBucket.findUnique({ where: { key } });
  const retryAfterSeconds = blocked
    ? Math.max(1, Math.ceil((blocked.resetAt.getTime() - now.getTime()) / 1000))
    : windowMs / 1000;

  return { allowed: false, remaining: 0, retryAfterSeconds };
}

export async function clearRateLimit(key: string): Promise<void> {
  await prisma.rateLimitBucket.delete({ where: { key } }).catch(() => undefined);
}

/**
 * Cloudflare's edge addresses, from https://www.cloudflare.com/ips/ (checked
 * 18 November 2026; the list rarely changes). Behind Cloudflare, the nearest
 * proxy is always one of these servers, so on its own it would put every
 * visitor under a handful of shared addresses.
 */
const CLOUDFLARE_RANGES = [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22",
  "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20",
  "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
  "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
  "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32",
  "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32",
];

const cloudflare = new BlockList();
for (const range of CLOUDFLARE_RANGES) {
  const [network, bits] = range.split("/");
  cloudflare.addSubnet(network, Number(bits), network.includes(":") ? "ipv6" : "ipv4");
}

function cleanIp(value: string | null | undefined): string | null {
  const ip = value?.trim().replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, "");
  return ip && isIP(ip) ? ip : null;
}

/** True when `ip` is one of Cloudflare's servers. */
export function isCloudflareIp(ip: string): boolean {
  const clean = cleanIp(ip);
  return clean !== null && cloudflare.check(clean, isIP(clean) === 6 ? "ipv6" : "ipv4");
}

/**
 * The visitor's address from the request headers.
 *
 * Only the right-most `X-Forwarded-For` entry is trusted: it is the address
 * the nearest proxy (nginx's `$proxy_add_x_forwarded_for`) saw, or the socket
 * address Next.js fills in when no proxy is involved. Entries to its left come
 * from the client and can be anything, so reading the first one would let a
 * caller pick a fresh IP per request and skip the login limits.
 *
 * When that nearest address is a Cloudflare server, Cloudflare's own
 * `CF-Connecting-IP` header names the visitor. It is believed only then, so
 * someone reaching the host directly can't choose their address with it.
 */
export function clientIpFrom(get: (name: string) => string | null): string {
  const nearest = get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (nearest) {
    if (isCloudflareIp(nearest)) return cleanIp(get("cf-connecting-ip")) ?? nearest;
    return nearest;
  }
  return get("x-real-ip")?.trim() || "unknown";
}

/** Client IP used as the rate-limit key (see clientIpFrom). */
export async function requestIp(): Promise<string> {
  try {
    const store = await headers();
    return clientIpFrom((name) => store.get(name));
  } catch {
    return "unknown";
  }
}

export function minutesFromSeconds(seconds: number): number {
  return Math.max(1, Math.ceil(seconds / 60));
}
