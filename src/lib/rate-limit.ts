import "server-only";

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
 * Client IP used as the rate-limit key.
 *
 * Only the right-most `X-Forwarded-For` entry is trusted: it is the address
 * the nearest proxy (nginx's `$proxy_add_x_forwarded_for`) saw, or the socket
 * address Next.js fills in when no proxy is involved. Entries to its left come
 * from the client and can be anything, so reading the first one would let a
 * caller pick a fresh IP per request and skip the login limits.
 */
export async function requestIp(): Promise<string> {
  try {
    const store = await headers();
    const forwarded = store.get("x-forwarded-for");
    const nearest = forwarded?.split(",").at(-1)?.trim();
    if (nearest) return nearest;
    return store.get("x-real-ip")?.trim() || "unknown";
  } catch {
    return "unknown";
  }
}

export function minutesFromSeconds(seconds: number): number {
  return Math.max(1, Math.ceil(seconds / 60));
}
