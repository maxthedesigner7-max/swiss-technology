import { describe, expect, it } from "vitest";
import { addMonths, WARRANTY_MONTHS, warrantyWindow } from "@/lib/warranty";

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("warranty period", () => {
  it("is the up-to-6-months the shop publishes", () => {
    expect(WARRANTY_MONTHS).toBe(6);
  });

  it("adds calendar months and clamps to the last day of a short month", () => {
    expect(addMonths(at("2026-05-19"), 6).toISOString()).toBe("2026-11-19T00:00:00.000Z");
    expect(addMonths(at("2026-08-31"), 6).toISOString()).toBe("2027-02-28T00:00:00.000Z");
    expect(addMonths(at("2027-08-31"), 6).toISOString()).toBe("2028-02-29T00:00:00.000Z");
    expect(addMonths(at("2026-11-19"), -6).toISOString()).toBe("2026-05-19T00:00:00.000Z");
    expect(addMonths(at("2026-12-15"), 1).toISOString()).toBe("2027-01-15T00:00:00.000Z");
  });

  it("counts down inside the window", () => {
    const now = at("2026-11-19");
    const result = warrantyWindow(at("2026-09-19"), now); // two months in
    expect(result.active).toBe(true);
    expect(result.expiresAt.toISOString()).toBe("2027-03-19T00:00:00.000Z");
    expect(result.daysTotal).toBeGreaterThanOrEqual(181);
    expect(result.daysTotal).toBeLessThanOrEqual(184);
    expect(result.daysLeft).toBe(120);
    expect(result.percentLeft).toBeGreaterThan(60);
    expect(result.percentLeft).toBeLessThan(70);
  });

  it("ends after 6 months, not after a year", () => {
    const now = at("2026-11-19");
    const sevenMonths = warrantyWindow(at("2026-04-19"), now);
    expect(sevenMonths.active).toBe(false);
    expect(sevenMonths.daysLeft).toBe(0);
    expect(sevenMonths.percentLeft).toBe(0);
    // Under a 1-year rule this purchase would still have been covered.
    expect(warrantyWindow(at("2026-05-18"), now).active).toBe(false);
    expect(warrantyWindow(at("2026-05-20"), now).active).toBe(true);
  });

  it("shows a new purchase as fully covered, and never more than that", () => {
    const now = at("2026-11-19");
    const fresh = warrantyWindow(now, now);
    expect(fresh.active).toBe(true);
    expect(fresh.daysLeft).toBe(fresh.daysTotal);
    expect(fresh.percentLeft).toBe(100);
    // A purchase date in the future (clock skew) cannot add days.
    const future = warrantyWindow(at("2026-11-25"), now);
    expect(future.daysLeft).toBe(future.daysTotal);
    expect(future.percentLeft).toBe(100);
  });
});
