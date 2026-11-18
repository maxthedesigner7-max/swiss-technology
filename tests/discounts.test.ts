import { describe, expect, it } from "vitest";
import {
  discountAmountForSnapshot,
  evaluateDiscount,
  isValidDiscountCode,
  normalizeDiscountCode,
  type DiscountLike,
} from "@/lib/discounts";

const NOW = new Date("2026-11-18T12:00:00Z");

function discount(overrides: Partial<DiscountLike> = {}): DiscountLike {
  return {
    code: "WELCOME10",
    type: "percentage",
    value: 1000, // basis points: 10%
    minSubtotal: 0,
    maxUses: null,
    usedCount: 0,
    startsAt: null,
    endsAt: null,
    active: true,
    ...overrides,
  };
}

const delivery = { subtotal: 2000, deliveryFee: 25, fulfillment: "delivery" };

describe("discount codes", () => {
  it("normalizes and validates what shoppers type", () => {
    expect(normalizeDiscountCode("  welcome10 ")).toBe("WELCOME10");
    expect(isValidDiscountCode("welcome-10")).toBe(true);
    expect(isValidDiscountCode("A")).toBe(false);
    expect(isValidDiscountCode("WITH SPACE")).toBe(false);
  });
});

describe("evaluateDiscount", () => {
  it("takes a percentage off the subtotal, rounded to whole dirhams", () => {
    const result = evaluateDiscount(discount({ value: 1250 }), { ...delivery, subtotal: 1999 }, NOW);
    expect(result).toMatchObject({ ok: true, amount: 250 }); // 12.5% of 1999 = 249.875
  });

  it("never takes more than the subtotal for a fixed amount", () => {
    const result = evaluateDiscount(discount({ type: "fixed", value: 500 }), { ...delivery, subtotal: 300 }, NOW);
    expect(result).toMatchObject({ ok: true, amount: 300 });
  });

  it("covers the delivery fee for free-delivery codes, but not on pickup or already-free orders", () => {
    const freeDelivery = discount({ type: "free-delivery", value: 0 });
    expect(evaluateDiscount(freeDelivery, delivery, NOW)).toMatchObject({ ok: true, amount: 25 });
    expect(evaluateDiscount(freeDelivery, { ...delivery, fulfillment: "pickup", deliveryFee: 0 }, NOW).ok).toBe(false);
    expect(evaluateDiscount(freeDelivery, { ...delivery, deliveryFee: 0 }, NOW).ok).toBe(false);
  });

  it("refuses inactive, not-yet-started, expired and used-up codes", () => {
    expect(evaluateDiscount(discount({ active: false }), delivery, NOW).ok).toBe(false);
    expect(evaluateDiscount(discount({ startsAt: new Date("2026-11-19T00:00:00Z") }), delivery, NOW).ok).toBe(false);
    expect(evaluateDiscount(discount({ endsAt: new Date("2026-11-18T11:59:59Z") }), delivery, NOW).ok).toBe(false);
    expect(evaluateDiscount(discount({ maxUses: 5, usedCount: 5 }), delivery, NOW).ok).toBe(false);
    expect(evaluateDiscount(discount({ maxUses: 5, usedCount: 4 }), delivery, NOW).ok).toBe(true);
  });

  it("asks for the minimum spend", () => {
    expect(evaluateDiscount(discount({ minSubtotal: 2500 }), delivery, NOW).ok).toBe(false);
    expect(evaluateDiscount(discount({ minSubtotal: 2000 }), delivery, NOW).ok).toBe(true);
  });
});

describe("discountAmountForSnapshot", () => {
  it("is zero for no discount and never negative", () => {
    expect(discountAmountForSnapshot(null, 1000, 500, 25)).toBe(0);
    expect(discountAmountForSnapshot("percentage", -500, 500, 25)).toBe(0);
    expect(discountAmountForSnapshot("fixed", 100, -10, 25)).toBe(0);
  });
});
