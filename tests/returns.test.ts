import { describe, expect, it } from "vitest";
import { daysPhrase, merchantReturnPolicy, returnsFaqAnswer, returnsLine, returnsTermsText } from "@/lib/returns";

describe("return window wording", () => {
  it("counts days in English", () => {
    expect(daysPhrase(1, "en")).toBe("1 day");
    expect(daysPhrase(7, "en")).toBe("7 days");
    expect(daysPhrase(14, "en")).toBe("14 days");
  });

  it("counts days in Arabic with the right form", () => {
    expect(daysPhrase(1, "ar")).toBe("يوم واحد");
    expect(daysPhrase(2, "ar")).toBe("يومين");
    expect(daysPhrase(3, "ar")).toBe("3 أيام");
    expect(daysPhrase(7, "ar")).toBe("7 أيام");
    expect(daysPhrase(10, "ar")).toBe("10 أيام");
    expect(daysPhrase(11, "ar")).toBe("11 يومًا");
    expect(daysPhrase(14, "ar")).toBe("14 يومًا");
  });

  it("states the window on the product page", () => {
    expect(returnsLine(7, "en")).toBe("Return it within 7 days");
    expect(returnsLine(7, "ar")).toBe("يمكنك إرجاعه خلال 7 أيام");
  });

  it("puts the same number in the Terms, the FAQ and the product line", () => {
    for (const locale of ["en", "ar"] as const) {
      const number = daysPhrase(7, locale);
      expect(returnsTermsText(7, locale)).toContain(number);
      expect(returnsFaqAnswer(7, locale)).toContain(number);
      expect(returnsLine(7, locale)).toContain(number);
    }
  });

  it("follows the setting, not a fixed 7", () => {
    expect(returnsTermsText(14, "en")).toContain("14 days");
    expect(returnsFaqAnswer(14, "en")).toContain("14 days");
    expect(returnsFaqAnswer(14, "en")).not.toContain("7 days");
  });

  it("says nothing about the window while online returns are off", () => {
    expect(returnsTermsText(0, "en")).toBeNull();
    expect(returnsTermsText(0, "ar")).toBeNull();
    expect(returnsFaqAnswer(0, "en")).not.toMatch(/within \d/);
    expect(returnsFaqAnswer(0, "en")).toContain("warranty");
    expect(returnsFaqAnswer(0, "ar")).not.toMatch(/\d+ (أيام|يومًا)/);
  });

  it("promises only the refund route My account already has, and nothing about free returns or fees", () => {
    for (const text of [returnsTermsText(7, "en"), returnsFaqAnswer(7, "en"), returnsLine(7, "en")]) {
      expect(text).not.toMatch(/\bfree\b/i);
      expect(text).not.toMatch(/money[- ]back/i);
    }
    expect(returnsTermsText(7, "en")).toContain("once we have received and checked the device");
    expect(returnsFaqAnswer(7, "en")).toContain("once we've received and checked the device");
  });
});

describe("return policy in Google's product data", () => {
  const url = "https://example.test/terms#returns";

  it("states a finite window and nothing else that is not known", () => {
    expect(merchantReturnPolicy(7, url)).toEqual({
      "@type": "MerchantReturnPolicy",
      applicableCountry: "AE",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 7,
      merchantReturnLink: url,
    });
    const policy = merchantReturnPolicy(7, url) as Record<string, unknown>;
    expect(policy).not.toHaveProperty("returnFees");
    expect(policy).not.toHaveProperty("returnMethod");
  });

  it("is left out while online returns are off, and the day count is a whole number", () => {
    expect(merchantReturnPolicy(0, url)).toBeUndefined();
    expect(merchantReturnPolicy(-1, url)).toBeUndefined();
    expect(merchantReturnPolicy(6.6, url)?.merchantReturnDays).toBe(7);
  });
});
