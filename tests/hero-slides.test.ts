import { describe, expect, it } from "vitest";
import {
  chooseSlides,
  dwellMs,
  HERO_MAX_CAMPAIGNS,
  HERO_MAX_DWELL_MS,
  HERO_MAX_SLIDES,
  HERO_MIN_DWELL_MS,
  leadPhoto,
  pickOfTheDay,
  slideDwellMs,
  slideStatKey,
  uaeDayNumber,
  wordCount,
  type CampaignSlide,
  type ProductSlide,
  type SlideProduct,
} from "@/lib/hero-slides";
import { sanitizeHeroEvents, uaeDay } from "@/lib/hero-stats";

function product(slug: string, o: Partial<SlideProduct> = {}): SlideProduct {
  return { slug, price: 1000, oldPrice: null, stock: 1, featured: false, images: [`/products/${slug}/1.jpg`], ...o };
}

const NOW = new Date("2026-11-19T08:00:00Z"); // 12:00 in the UAE

describe("how long a slide stays", () => {
  it("counts words", () => {
    expect(wordCount("White Friday", null, "deals on graded tech ")).toBe(6);
    expect(wordCount()).toBe(0);
  });

  it("allows about three words a second plus a few seconds, kept between 6 and 10 seconds", () => {
    expect(dwellMs(4)).toBe(HERO_MIN_DWELL_MS);
    expect(dwellMs(20)).toBe(9667);
    expect(dwellMs(200)).toBe(HERO_MAX_DWELL_MS);
  });

  it("gives a text-heavy campaign longer than a device", () => {
    const device = { kind: "product", name: "MacBook Pro 14 M2 Pro 512GB" } as ProductSlide;
    const campaign = {
      kind: "campaign",
      eyebrow: "White Friday",
      title: "White Friday deals on graded tech",
      subtitle: "10% off every in-stock device. iPhones, iPads, laptops and more, in store and online.",
      ctaLabel: "Shop the deals",
    } as CampaignSlide;
    expect(slideDwellMs(device)).toBeGreaterThanOrEqual(HERO_MIN_DWELL_MS);
    expect(slideDwellMs(device)).toBeLessThan(7000);
    expect(slideDwellMs(campaign)).toBeGreaterThan(slideDwellMs(device));
    expect(slideDwellMs(campaign)).toBeLessThanOrEqual(HERO_MAX_DWELL_MS);
  });

  it("names a slide for the counts by what it is", () => {
    expect(slideStatKey({ kind: "product", slug: "iphone-15" } as ProductSlide)).toBe("product:iphone-15");
    expect(slideStatKey({ kind: "campaign", key: "abc123" } as CampaignSlide)).toBe("banner:abc123");
  });
});

describe("pick of the day", () => {
  const stock = [
    product("a", { oldPrice: 1250 }), // 20% off
    product("b", { oldPrice: 1111 }), // 10% off
    product("c", { featured: true }),
    product("d"),
    product("e"),
    product("f"),
  ];

  it("is the same all day and changes at midnight in the UAE", () => {
    expect(pickOfTheDay(stock, new Date("2026-11-19T00:30:00Z"))?.slug).toBe(pickOfTheDay(stock, new Date("2026-11-19T19:59:00Z"))?.slug);
    expect(uaeDayNumber(new Date("2026-11-19T20:00:00Z"))).toBe(uaeDayNumber(new Date("2026-11-19T19:59:00Z")) + 1);
  });

  it("goes through the five best devices, one a day", () => {
    const picks = new Set<string>();
    for (let day = 0; day < 5; day++) picks.add(pickOfTheDay(stock, new Date(NOW.getTime() + day * 86_400_000))!.slug);
    expect(picks.size).toBe(5);
    expect(picks.has("f")).toBe(false); // the sixth is not in the top five
  });

  it("only ever picks a device that is in stock and has a photo", () => {
    const list = [product("sold", { stock: 0, oldPrice: 5000 }), product("nophoto", { images: [], oldPrice: 5000 }), product("ok")];
    for (let day = 0; day < 6; day++) expect(pickOfTheDay(list, new Date(NOW.getTime() + day * 86_400_000))?.slug).toBe("ok");
    expect(pickOfTheDay([product("x", { stock: 0 })], NOW)).toBeNull();
    expect(pickOfTheDay([], NOW)).toBeNull();
  });

  it("gives a lead campaign without a photo the best-marked-down device's photo", () => {
    expect(leadPhoto(stock)).toBe("/products/a/1.jpg");
    expect(leadPhoto([])).toBeNull();
  });
});

describe("choosing the slides", () => {
  const products = ["p1", "p2", "p3", "p4", "p5", "p6"].map((slug) => product(slug, { featured: slug === "p4" || slug === "p6" }));
  const campaign = (id: string) => ({ id });

  it("never shows more than four slides", () => {
    expect(HERO_MAX_SLIDES).toBe(4);
    expect(chooseSlides([campaign("1"), campaign("2")], products, NOW)).toHaveLength(4);
    expect(chooseSlides([], products, NOW)).toHaveLength(4);
  });

  it("puts live campaigns first, at most three, so a device always gets a turn", () => {
    const slides = chooseSlides([1, 2, 3, 4, 5].map((n) => campaign(String(n))), products, NOW);
    expect(slides.filter((slide) => slide.type === "campaign")).toHaveLength(HERO_MAX_CAMPAIGNS);
    expect(slides.slice(0, 3).every((slide) => slide.type === "campaign")).toBe(true);
    expect(slides[3].type).toBe("product");
  });

  it("leads with today's pick when no campaign runs, and shows it only once", () => {
    const slides = chooseSlides([], products, NOW);
    expect(slides[0]).toMatchObject({ type: "product", pick: true });
    const slugs = slides.map((slide) => (slide.type === "product" ? slide.item.slug : ""));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("follows the lead with featured devices before the rest", () => {
    const slides = chooseSlides([campaign("1")], products, NOW);
    const slugs = slides.slice(1).map((slide) => (slide.type === "product" ? slide.item.slug : ""));
    expect(slugs.slice(0, 2).sort()).toEqual(["p4", "p6"]);
  });

  it("skips sold-out devices and devices without a photo, and copes with a small shop", () => {
    const few = [product("only"), product("gone", { stock: 0 }), product("bare", { images: [] })];
    const slides = chooseSlides([], few, NOW);
    expect(slides).toHaveLength(1);
    expect(chooseSlides([], [], NOW)).toEqual([]);
    expect(chooseSlides([campaign("1")], [], NOW)).toHaveLength(1);
  });
});

describe("the banner's counts", () => {
  it("keeps well-formed events and drops the rest", () => {
    const events = sanitizeHeroEvents({
      events: [
        { key: "banner:cmabc123", e: "v" },
        { key: "product:iphone-15-pro-max-256gb", e: "c" },
        { key: "banner:../etc", e: "v" },
        { key: "other:abc", e: "v" },
        { key: "product:ok", e: "x" },
        { key: 5, e: "v" },
        null,
      ],
    });
    expect(events).toEqual([
      { key: "banner:cmabc123", e: "v" },
      { key: "product:iphone-15-pro-max-256gb", e: "c" },
    ]);
  });

  it("accepts only a list, and no more than a dozen", () => {
    expect(sanitizeHeroEvents(null)).toEqual([]);
    expect(sanitizeHeroEvents({ events: "nope" })).toEqual([]);
    const many = { events: Array.from({ length: 30 }, (_, n) => ({ key: `product:p${n}`, e: "v" })) };
    expect(sanitizeHeroEvents(many)).toHaveLength(12);
  });

  it("counts by the day in UAE time", () => {
    expect(uaeDay(new Date("2026-11-19T19:59:00Z"))).toBe("2026-11-19");
    expect(uaeDay(new Date("2026-11-19T20:00:00Z"))).toBe("2026-11-20");
  });
});
