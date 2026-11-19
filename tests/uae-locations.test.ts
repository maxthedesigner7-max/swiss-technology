import { describe, expect, it } from "vitest";
import { findEmirate, getEmiratesList, getPopularAreas, UAE_EMIRATES } from "@/lib/uae-locations";

describe("uae-locations", () => {
  it("contains all 8 Emirates and main metropolitan areas", () => {
    expect(UAE_EMIRATES).toHaveLength(8);
    const ids = UAE_EMIRATES.map((e) => e.id);
    expect(ids).toContain("dubai");
    expect(ids).toContain("abu-dhabi");
    expect(ids).toContain("sharjah");
    expect(ids).toContain("ajman");
    expect(ids).toContain("ras-al-khaimah");
    expect(ids).toContain("fujairah");
    expect(ids).toContain("umm-al-quwain");
    expect(ids).toContain("al-ain");
  });

  it("finds emirate by english name, arabic name, or id", () => {
    expect(findEmirate("Dubai")?.id).toBe("dubai");
    expect(findEmirate("دبي")?.id).toBe("dubai");
    expect(findEmirate("abu-dhabi")?.id).toBe("abu-dhabi");
    expect(findEmirate("أبوظبي")?.id).toBe("abu-dhabi");
    expect(findEmirate("Sharjah")?.id).toBe("sharjah");
  });

  it("returns localized emirates list for dropdowns", () => {
    const listEn = getEmiratesList("en");
    expect(listEn.some((e) => e.label === "Dubai")).toBe(true);
    expect(listEn.some((e) => e.label === "Abu Dhabi")).toBe(true);

    const listAr = getEmiratesList("ar");
    expect(listAr.some((e) => e.label === "دبي")).toBe(true);
    expect(listAr.some((e) => e.label === "أبوظبي")).toBe(true);
  });

  it("returns popular areas for quick 1-click selection in English and Arabic", () => {
    const dubaiEn = getPopularAreas("Dubai", "en");
    expect(dubaiEn).toContain("Business Bay");
    expect(dubaiEn).toContain("Dubai Marina");
    expect(dubaiEn).toContain("Al Barsha");

    const dubaiAr = getPopularAreas("دبي", "ar");
    expect(dubaiAr).toContain("البرشاء");
    expect(dubaiAr.length).toBeGreaterThan(5);

    const sharjahEn = getPopularAreas("Sharjah", "en");
    expect(sharjahEn).toContain("Al Majaz");
  });
});
