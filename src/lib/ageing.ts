/**
 * Stock ageing helpers. Client-safe so admin UI components can show a device's
 * age without pulling in the server-only ledger helpers.
 */

export const AGE_BUCKETS = [
  {
    key: "0-30",
    label: "0–30 days",
    short: "Fresh",
    maxDays: 30,
    bar: "bg-emerald-500",
    tone: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    text: "text-emerald-600",
  },
  {
    key: "31-60",
    label: "31–60 days",
    short: "Watch",
    maxDays: 60,
    bar: "bg-sky-500",
    tone: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
    text: "text-sky-600",
  },
  {
    key: "61-90",
    label: "61–90 days",
    short: "Slow",
    maxDays: 90,
    bar: "bg-amber-500",
    tone: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    text: "text-amber-600",
  },
  {
    key: "90+",
    label: "90+ days",
    short: "Stale",
    maxDays: Number.POSITIVE_INFINITY,
    bar: "bg-red-500",
    tone: "bg-red-50 text-red-700 ring-1 ring-red-200",
    text: "text-red-600",
  },
] as const;

export function daysOnHand(stockedAt: Date | string, now = new Date()): number {
  const start = new Date(stockedAt);
  start.setHours(0, 0, 0, 0);
  const end = new Date(now);
  end.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
}

export function ageBucketFor(days: number) {
  return AGE_BUCKETS.find((bucket) => days <= bucket.maxDays) ?? AGE_BUCKETS[AGE_BUCKETS.length - 1];
}
