import { describe, expect, it } from "vitest";

describe("Customer Account Warranty & Device Vault", () => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const WARRANTY_DAYS = 365;

  function calculateWarranty(purchasedAt: Date, now: Date = new Date()) {
    const warrantyExpiresAt = new Date(purchasedAt.getTime() + WARRANTY_DAYS * DAY_MS);
    const diffMs = warrantyExpiresAt.getTime() - now.getTime();
    const warrantyDaysLeft = Math.max(0, Math.ceil(diffMs / DAY_MS));
    const isWarrantyActive = diffMs > 0;
    const warrantyPercentLeft = isWarrantyActive
      ? Math.min(100, Math.max(5, Math.round((warrantyDaysLeft / WARRANTY_DAYS) * 100)))
      : 0;
    return {
      warrantyExpiresAt,
      warrantyDaysLeft,
      isWarrantyActive,
      warrantyPercentLeft,
    };
  }

  it("calculates active warranty correctly for a recent purchase", () => {
    const now = new Date("2026-11-19T00:00:00Z");
    const purchasedAt = new Date("2026-05-19T00:00:00Z"); // 6 months ago (approx 184 days)
    const result = calculateWarranty(purchasedAt, now);

    expect(result.isWarrantyActive).toBe(true);
    expect(result.warrantyDaysLeft).toBeGreaterThan(170);
    expect(result.warrantyDaysLeft).toBeLessThan(190);
    expect(result.warrantyPercentLeft).toBeGreaterThan(45);
    expect(result.warrantyPercentLeft).toBeLessThan(55);
    expect(result.warrantyExpiresAt.getTime()).toBe(purchasedAt.getTime() + 365 * DAY_MS);
  });

  it("marks warranty as expired after 365 days", () => {
    const now = new Date("2026-11-19T00:00:00Z");
    const purchasedAt = new Date("2025-10-01T00:00:00Z"); // more than 1 year ago
    const result = calculateWarranty(purchasedAt, now);

    expect(result.isWarrantyActive).toBe(false);
    expect(result.warrantyDaysLeft).toBe(0);
    expect(result.warrantyPercentLeft).toBe(0);
  });

  it("handles new purchase with 100% warranty", () => {
    const now = new Date("2026-11-19T00:00:00Z");
    const purchasedAt = new Date("2026-11-19T00:00:00Z");
    const result = calculateWarranty(purchasedAt, now);

    expect(result.isWarrantyActive).toBe(true);
    expect(result.warrantyDaysLeft).toBe(365);
    expect(result.warrantyPercentLeft).toBe(100);
  });
});
