/**
 * The warranty the shop publishes: up to 6 months of hardware and software
 * cover on a certified device, the exact period for each device confirmed
 * before the sale (see the FAQ and the promises in the storefront copy).
 * The customer account's device list counts down from the purchase date.
 *
 * Keep WARRANTY_MONTHS in step with the "up to 6 months" wording in
 * src/i18n/copy.ts and src/i18n/account-copy.ts.
 */
export const WARRANTY_MONTHS = 6;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * `date` moved by whole calendar months (UTC). The day of the month is kept
 * where the target month is long enough, otherwise it becomes that month's
 * last day (31 August + 6 months is 28 February, not 3 March).
 */
export function addMonths(date: Date, months: number): Date {
  const month = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), month + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      month,
      Math.min(date.getUTCDate(), lastDay),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds(),
    ),
  );
}

export type WarrantyWindow = {
  /** Length of the longest cover, in days (about 183). */
  daysTotal: number;
  /** The latest the cover can run to. */
  expiresAt: Date;
  /** Days left of the longest cover, 0 once it has ended. */
  daysLeft: number;
  /** For a progress bar: 100 when new, never below 5 while still active, 0 once ended. */
  percentLeft: number;
  active: boolean;
};

/** Where a device bought (or delivered) at `purchasedAt` stands in its warranty. */
export function warrantyWindow(purchasedAt: Date, now: Date = new Date()): WarrantyWindow {
  const expiresAt = addMonths(purchasedAt, WARRANTY_MONTHS);
  const daysTotal = Math.round((expiresAt.getTime() - purchasedAt.getTime()) / DAY_MS);
  const remaining = expiresAt.getTime() - now.getTime();
  const active = remaining > 0;
  const daysLeft = active ? Math.min(daysTotal, Math.ceil(remaining / DAY_MS)) : 0;
  const percentLeft = active ? Math.min(100, Math.max(5, Math.round((daysLeft / daysTotal) * 100))) : 0;
  return { daysTotal, expiresAt, daysLeft, percentLeft, active };
}
