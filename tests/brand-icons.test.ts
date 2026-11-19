import { describe, expect, it } from "vitest";
import React from "react";
import { BrandLogo, AppleLogo, SamsungLogo, GoogleLogo, DellLogo, HpLogo, LenovoLogo, GarminLogo, AnkerLogo } from "@/components/brand-icons";

describe("brand-icons", () => {
  it("exports individual brand logo components", () => {
    expect(typeof AppleLogo).toBe("function");
    expect(typeof SamsungLogo).toBe("function");
    expect(typeof GoogleLogo).toBe("function");
    expect(typeof DellLogo).toBe("function");
    expect(typeof HpLogo).toBe("function");
    expect(typeof LenovoLogo).toBe("function");
    expect(typeof GarminLogo).toBe("function");
    expect(typeof AnkerLogo).toBe("function");
  });

  it("resolves logos correctly from BrandLogo helper", () => {
    const apple = BrandLogo({ name: "Apple" });
    expect(apple).toBeDefined();
    expect(apple.type).toBe(AppleLogo);

    const samsung = BrandLogo({ name: "Samsung" });
    expect(samsung.type).toBe(SamsungLogo);

    const google = BrandLogo({ name: "google" });
    expect(google.type).toBe(GoogleLogo);

    const dell = BrandLogo({ name: "DELL" });
    expect(dell.type).toBe(DellLogo);

    const hp = BrandLogo({ name: "HP" });
    expect(hp.type).toBe(HpLogo);

    const unknown = BrandLogo({ name: "CustomBrand" });
    expect(unknown).toBeDefined();
  });
});
