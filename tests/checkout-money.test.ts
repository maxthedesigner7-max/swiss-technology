import { describe, expect, it } from "vitest";
import { salePrice, withSale } from "@/lib/banners";
import {
  DEFAULT_STORE_SETTINGS,
  deliveryFeeForStore,
  enabledFulfillmentOptions,
  paymentOptionsFor,
  vatBreakdownAtRate,
} from "@/lib/store-config";

describe("delivery fee", () => {
  const settings = { deliveryFee: 25, freeDeliveryOver: 1000 };

  it("charges the fee below the free-delivery threshold and nothing from it", () => {
    expect(deliveryFeeForStore(999, "delivery", settings)).toBe(25);
    expect(deliveryFeeForStore(1000, "delivery", settings)).toBe(0);
  });

  it("is free for store pickup", () => {
    expect(deliveryFeeForStore(10, "pickup", settings)).toBe(0);
  });

  it("always charges the fee when the threshold is switched off (0)", () => {
    expect(deliveryFeeForStore(50_000, "delivery", { deliveryFee: 25, freeDeliveryOver: 0 })).toBe(25);
  });
});

describe("VAT on the invoice", () => {
  it("splits a VAT-inclusive price into net and VAT that add back up", () => {
    const { net, vat } = vatBreakdownAtRate(1050, 500);
    expect(net).toBe(1000);
    expect(vat).toBe(50);
    for (const gross of [1, 99, 4139, 8099]) {
      const parts = vatBreakdownAtRate(gross, 500);
      expect(parts.net + parts.vat).toBe(gross);
    }
  });

  it("has no VAT at a zero or broken rate", () => {
    expect(vatBreakdownAtRate(500, 0)).toEqual({ net: 500, vat: 0 });
    expect(vatBreakdownAtRate(500, Number.NaN)).toEqual({ net: 500, vat: 0 });
  });
});

describe("store-wide sale", () => {
  it("takes the percentage off and never goes below 1 dirham", () => {
    expect(salePrice(1000, 15)).toBe(850);
    expect(salePrice(1, 99)).toBe(1);
  });

  it("only discounts in-stock listings and shows the regular price crossed out", () => {
    const sale = { percent: 10 };
    expect(withSale({ price: 1000, oldPrice: null, stock: 1 }, sale)).toEqual({ price: 900, oldPrice: 1000, stock: 1 });
    expect(withSale({ price: 1000, oldPrice: 1200, stock: 1 }, sale)).toEqual({ price: 900, oldPrice: 1200, stock: 1 });
    expect(withSale({ price: 1000, oldPrice: null, stock: 0 }, sale)).toEqual({ price: 1000, oldPrice: null, stock: 0 });
    expect(withSale({ price: 1000, oldPrice: null, stock: 3 }, null).price).toBe(1000);
  });
});

describe("checkout options", () => {
  it("offers only pickup when delivery is off", () => {
    const options = enabledFulfillmentOptions({ deliveryEnabled: false }).map((option) => option.value);
    expect(options).toEqual(["pickup"]);
  });

  it("matches payment methods to the fulfilment", () => {
    const values = (fulfillment: string) =>
      paymentOptionsFor(DEFAULT_STORE_SETTINGS, fulfillment).map((option) => option.value);
    expect(values("delivery")).toEqual(["cash-on-delivery", "bank-transfer"]);
    expect(values("pickup")).toEqual(["pay-in-store", "bank-transfer"]);
  });

  it("drops cash on delivery when there is no delivery", () => {
    const values = paymentOptionsFor({ ...DEFAULT_STORE_SETTINGS, deliveryEnabled: false }, "delivery").map(
      (option) => option.value,
    );
    expect(values).not.toContain("cash-on-delivery");
  });
});
