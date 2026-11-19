import { describe, expect, it } from "vitest";
import { bannerChecks, HEADLINE_MAX_WORDS, PHOTO_MIN_WIDTH, type BannerCheckInput } from "@/lib/banner-checks";
import { bannerPresets, parseUaeDateTime } from "@/lib/banner-config";
import { CARD_FILL_FROM, CARD_FILL_TO, heroCardFit, heroPhotoFit } from "@/lib/hero-photo-fit";

const at = (iso: string) => new Date(iso);

describe("campaign calendar (presets)", () => {
  it("lists every campaign's next run, earliest first, with valid dates", () => {
    const presets = bannerPresets(at("2026-11-19T10:00:00+04:00"));
    expect(presets.map((preset) => preset.key)).toEqual([
      "white-friday",
      "national-day",
      "shopping-festival",
      "new-year",
      "ramadan",
      "eid-al-fitr",
      "mothers-day",
      "eid-al-adha",
      "back-to-school",
    ]);
    for (const preset of presets) {
      const starts = parseUaeDateTime(preset.values.startsAt);
      const ends = parseUaeDateTime(preset.values.endsAt);
      expect(starts, preset.key).not.toBeNull();
      expect(ends, preset.key).not.toBeNull();
      expect(starts!.getTime(), preset.key).toBeLessThan(ends!.getTime());
      expect(ends!.getTime(), preset.key).toBeGreaterThan(at("2026-11-19T10:00:00+04:00").getTime());
    }
    const sorted = [...presets].sort((a, b) => a.values.startsAt.localeCompare(b.values.startsAt));
    expect(presets).toEqual(sorted);
  });

  it("keeps White Friday on 26–30 November, and moves it to next year once it has passed", () => {
    const now = bannerPresets(at("2026-11-19T10:00:00+04:00")).find((preset) => preset.key === "white-friday")!;
    expect(now.values.startsAt).toBe("2026-11-26T00:00");
    expect(now.values.endsAt).toBe("2026-11-30T23:59");
    const later = bannerPresets(at("2026-12-04T10:00:00+04:00")).find((preset) => preset.key === "white-friday")!;
    expect(later.values.startsAt).toBe("2027-11-26T00:00");
  });

  it("only White Friday and National Day start a store-wide sale", () => {
    const withSale = bannerPresets(at("2026-11-19T10:00:00+04:00"))
      .filter((preset) => preset.values.salePercent !== "")
      .map((preset) => preset.key);
    expect(withSale).toEqual(["white-friday", "national-day"]);
  });

  it("marks moon- and festival-dated campaigns as approximate", () => {
    const presets = bannerPresets(at("2026-11-19T10:00:00+04:00"));
    const approximate = presets.filter((preset) => preset.approximate).map((preset) => preset.key);
    expect(approximate).toEqual(expect.arrayContaining(["ramadan", "eid-al-fitr", "eid-al-adha", "shopping-festival"]));
    expect(presets.find((preset) => preset.key === "white-friday")!.approximate).toBe(false);
  });

  it("carries New Year over the turn of the year, and has an Arabic text for every campaign", () => {
    const newYear = bannerPresets(at("2027-01-01T12:00:00+04:00")).find((preset) => preset.key === "new-year")!;
    expect(newYear.values.startsAt).toBe("2026-12-26T00:00");
    expect(newYear.values.endsAt).toBe("2027-01-02T23:59");
    for (const preset of bannerPresets(at("2026-11-19T10:00:00+04:00"))) {
      expect(preset.values.titleAr, preset.key).toMatch(/[؀-ۿ]/);
      expect(preset.values.ctaLabelAr, preset.key).toMatch(/[؀-ۿ]/);
    }
  });

  it("keeps every campaign's text short enough to pass the banner checks", () => {
    for (const preset of bannerPresets(at("2026-11-19T10:00:00+04:00"))) {
      const { eyebrow, title, titleAr, subtitle, ctaLabel } = preset.values;
      const warnings = bannerChecks({ eyebrow, title, titleAr, subtitle, ctaLabel, image: "", imageSize: null }).filter((check) => check.level === "warn");
      expect(warnings, preset.key).toEqual([]);
    }
  });

  it("drops a moon-dated campaign once every listed run has passed", () => {
    const keys = bannerPresets(at("2029-06-01T12:00:00+04:00")).map((preset) => preset.key);
    expect(keys).not.toContain("ramadan");
    expect(keys).toContain("white-friday");
  });
});

describe("banner checks", () => {
  const base: BannerCheckInput = {
    eyebrow: "White Friday",
    title: "White Friday deals on graded tech",
    titleAr: "عروض الجمعة البيضاء",
    subtitle: "10% off every in-stock device.",
    ctaLabel: "Shop the deals",
    image: "/media/a.jpg",
    imageSize: { width: 1200, height: 800 },
  };
  const levels = (input: BannerCheckInput) => bannerChecks(input).map((check) => check.level);

  it("passes a short headline, readable text and a sharp photo", () => {
    expect(levels(base)).not.toContain("warn");
  });

  it("says how long a slide stays", () => {
    const stay = bannerChecks(base).find((check) => /A slide stays/.test(check.text))!;
    expect(stay.level).toBe("ok");
    expect(stay.text).toMatch(/stays 3 seconds/);
  });

  it("warns about a long headline", () => {
    const long = { ...base, title: Array.from({ length: HEADLINE_MAX_WORDS + 2 }, (_, i) => `word${i}`).join(" ") };
    expect(bannerChecks(long).some((check) => check.level === "warn" && /headline/i.test(check.text))).toBe(true);
  });

  it("warns when the headline and button are more than can be read in a slide's 3 seconds", () => {
    const wordy = { ...base, title: "Short headline", ctaLabel: Array.from({ length: 9 }, (_, i) => `w${i}`).join(" ") };
    expect(bannerChecks(wordy).some((check) => check.level === "warn" && /3 seconds/.test(check.text))).toBe(true);
    // Nine words (3 seconds of reading) still fit.
    expect(bannerChecks(base).some((check) => check.level === "warn" && /seconds/.test(check.text))).toBe(false);
  });

  it("only mentions, and does not warn about, a long supporting line", () => {
    const longLine = { ...base, subtitle: Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ") };
    const checks = bannerChecks(longLine);
    expect(checks.some((check) => check.level === "warn" && /seconds/.test(check.text))).toBe(false);
    expect(checks.some((check) => /skimmed/.test(check.text))).toBe(true);
  });

  it("does not flag a too-long headline twice", () => {
    const long = { ...base, title: Array.from({ length: HEADLINE_MAX_WORDS + 3 }, (_, i) => `word${i}`).join(" ") };
    const warnings = bannerChecks(long).filter((check) => check.level === "warn");
    expect(warnings.filter((check) => /headline/i.test(check.text))).toHaveLength(1);
    expect(warnings.some((check) => /seconds/.test(check.text))).toBe(false);
  });

  it("warns about a small photo and says nothing about one that is sharp enough", () => {
    const small = { ...base, imageSize: { width: PHOTO_MIN_WIDTH - 1, height: 600 } };
    expect(bannerChecks(small).some((check) => check.level === "warn" && /soft/.test(check.text))).toBe(true);
    expect(bannerChecks({ ...base, imageSize: { width: PHOTO_MIN_WIDTH, height: 600 } }).some((check) => /soft/.test(check.text))).toBe(false);
  });

  it("explains a photo whose shape won't fill the banner", () => {
    const tall = { ...base, imageSize: { width: 1200, height: 1600 } };
    expect(bannerChecks(tall).some((check) => check.level === "info" && /whole/.test(check.text))).toBe(true);
  });

  it("says what happens without a photo, and flags a missing Arabic headline", () => {
    const none = { ...base, image: "", imageSize: null, titleAr: "" };
    const texts = bannerChecks(none).map((check) => check.text);
    expect(texts.some((text) => /best-reduced device/.test(text))).toBe(true);
    expect(texts.some((text) => /No Arabic headline/.test(text))).toBe(true);
  });

  it("stays quiet about a photo it can't measure (another site's)", () => {
    const external = { ...base, image: "https://example.com/a.jpg", imageSize: null };
    expect(bannerChecks(external).some((check) => /photo/i.test(check.text))).toBe(false);
  });
});

describe("photo fit for the phone swipe-row thumbnails", () => {
  it("fills the square thumbnail only with photos close to square, which the 16:9 lead card shows whole on phones", () => {
    expect(heroCardFit(1)).toBe("object-cover sm:object-contain");
    expect(heroCardFit(1.3)).toBe("object-cover sm:object-cover");
    expect(heroPhotoFit(1)).toBe("object-contain");
  });

  it("shows wide, tall and unmeasured photos whole in the thumbnail", () => {
    expect(heroCardFit(1.6)).toBe("object-contain sm:object-cover");
    expect(heroCardFit(0.6)).toBe("object-contain sm:object-contain");
    expect(heroCardFit(2.4)).toBe("object-contain sm:object-contain");
    expect(heroCardFit(null)).toBe("object-contain sm:object-contain");
  });

  it("follows the same rule as the lead from the small-tablet width up", () => {
    for (const ratio of [0.7, CARD_FILL_FROM, 1, 1.15, CARD_FILL_TO, 1.5, 1.9, 2.1]) {
      const wide = heroCardFit(ratio).split(" ")[1];
      const lead = heroPhotoFit(ratio);
      const leadWide = lead.includes("sm:object-cover") || lead === "object-cover" ? "sm:object-cover" : "sm:object-contain";
      expect(wide, `ratio ${ratio}`).toBe(leadWide);
    }
  });
});
