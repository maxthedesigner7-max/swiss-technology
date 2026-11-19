/**
 * Shared rules for the home page campaign banners (Admin → Banners): the
 * themes, field limits, how a banner's dates read in UAE time, and the ready
 * made campaign calendar (presets). No database access here, so client code
 * can use it.
 */

export const BANNER_THEMES = [
  { key: "red", label: "Swiss red", hint: "Red with white text — sales and big events" },
  { key: "dark", label: "Night", hint: "Near-black with white text — premium launches" },
  { key: "light", label: "Soft", hint: "Soft blush with dark text — everyday messages" },
] as const;

export type BannerTheme = (typeof BANNER_THEMES)[number]["key"];

export function bannerTheme(value: string | null | undefined): BannerTheme {
  return BANNER_THEMES.some((theme) => theme.key === value) ? (value as BannerTheme) : "red";
}

/** What the storefront needs to draw one campaign banner, already in the visitor's language. */
export type CampaignBanner = {
  id: string;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  href: string;
  image: string | null;
  theme: BannerTheme;
  /** ISO end time when the banner counts down to it. */
  countdownTo: string | null;
};

export const BANNER_LIMITS = {
  title: 80,
  eyebrow: 40,
  subtitle: 140,
  ctaLabel: 30,
  href: 300,
  image: 500,
} as const;

/** Common places a banner can point to, offered as suggestions in the form. */
export const BANNER_LINKS = [
  { href: "/shop?deals=1&sort=discount", label: "Deals (price drops)" },
  { href: "/shop", label: "All devices" },
  { href: "/shop?sort=popular", label: "Most popular" },
  { href: "/bulk-orders", label: "Bulk orders" },
  { href: "/contact", label: "Contact / visit the store" },
] as const;

/** The UAE has no daylight saving, so its offset is always +04:00. */
const UAE_OFFSET_MS = 4 * 60 * 60 * 1000;

/** A `datetime-local` value typed in UAE time → a Date, or null when empty or invalid. */
export function parseUaeDateTime(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+04:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A Date → the `datetime-local` value it reads as in UAE time. */
export function toUaeInput(date: Date | null | undefined): string {
  if (!date) return "";
  return new Date(date.getTime() + UAE_OFFSET_MS).toISOString().slice(0, 16);
}

/** "Thu 27 Nov, 9:00 AM" in UAE time. */
export function formatUae(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export type BannerSchedule = { active: boolean; startsAt: Date | null; endsAt: Date | null };

export type BannerStatus = "live" | "scheduled" | "ended" | "off";

export function bannerStatus(banner: BannerSchedule, now = new Date()): BannerStatus {
  if (!banner.active) return "off";
  if (banner.endsAt && banner.endsAt <= now) return "ended";
  if (banner.startsAt && banner.startsAt > now) return "scheduled";
  return "live";
}

/** The admin banner form's fields, as text inputs hold them. */
export type BannerFormValues = {
  id?: string;
  title: string;
  titleAr: string;
  eyebrow: string;
  eyebrowAr: string;
  subtitle: string;
  subtitleAr: string;
  ctaLabel: string;
  ctaLabelAr: string;
  href: string;
  image: string;
  theme: string;
  /** `datetime-local` values in UAE time. */
  startsAt: string;
  endsAt: string;
  showCountdown: boolean;
  active: boolean;
  /** Whole-number percent off every in-stock product while live; "" for none. */
  salePercent: string;
};

export const EMPTY_BANNER: BannerFormValues = {
  title: "",
  titleAr: "",
  eyebrow: "",
  eyebrowAr: "",
  subtitle: "",
  subtitleAr: "",
  ctaLabel: "",
  ctaLabelAr: "",
  href: "/shop?deals=1&sort=discount",
  image: "",
  theme: "red",
  startsAt: "",
  endsAt: "",
  showCountdown: false,
  active: true,
  salePercent: "",
};

export type BannerPreset = {
  key: string;
  label: string;
  /** The dates follow the moon or the festival's own calendar: check them before saving. */
  approximate: boolean;
  values: {
    eyebrow: string;
    eyebrowAr: string;
    title: string;
    titleAr: string;
    subtitle: string;
    subtitleAr: string;
    ctaLabel: string;
    ctaLabelAr: string;
    href: string;
    theme: BannerTheme;
    showCountdown: boolean;
    salePercent: string;
    startsAt: string;
    endsAt: string;
  };
};

type PresetSpec = {
  key: string;
  label: string;
  approximate: boolean;
  /** Start and end as `datetime-local` values in UAE time, for the years given. */
  ranges: (years: number[]) => [start: string, end: string][];
  values: Omit<BannerPreset["values"], "startsAt" | "endsAt">;
};

/** The same dates every year. `spansYear` ends the next January. */
const everyYear =
  (from: string, to: string, spansYear = false) =>
  (years: number[]): [string, string][] =>
    years.map((year) => [`${year}-${from}`, `${spansYear ? year + 1 : year}-${to}`]);

/** Dates that move with the moon (or the festival's calendar), listed year by year. Extend it once a year. */
const listed =
  (table: Record<number, [string, string]>) =>
  (): [string, string][] =>
    Object.keys(table)
      .map(Number)
      .sort((a, b) => a - b)
      .map((year) => table[year]);

const SHOP_DEALS = "/shop?deals=1&sort=discount";

/**
 * The UAE's shopping year, as starting points for the add form: what each
 * campaign says (English and Arabic), the colours, and the dates of its next
 * run. Nothing here sets a store-wide sale except White Friday and National
 * Day. Everything stays editable, and dates that follow the moon or the
 * festival's calendar are marked approximate so they get checked.
 */
const PRESETS: PresetSpec[] = [
  {
    key: "white-friday",
    label: "White Friday",
    approximate: false,
    ranges: everyYear("11-26T00:00", "11-30T23:59"),
    values: {
      eyebrow: "White Friday",
      eyebrowAr: "الجمعة البيضاء",
      title: "White Friday deals on graded tech",
      titleAr: "عروض الجمعة البيضاء على الأجهزة المصنّفة",
      subtitle: "10% off every in-stock device.",
      subtitleAr: "خصم 10% على كل الأجهزة المتوفرة.",
      ctaLabel: "Shop the deals",
      ctaLabelAr: "تسوّق العروض",
      href: SHOP_DEALS,
      theme: "dark",
      showCountdown: true,
      salePercent: "10",
    },
  },
  {
    key: "national-day",
    label: "UAE National Day",
    approximate: false,
    ranges: everyYear("11-30T00:00", "12-03T23:59"),
    values: {
      eyebrow: "Eid Al Etihad",
      eyebrowAr: "عيد الاتحاد",
      title: "Celebrate UAE National Day",
      titleAr: "احتفل معنا باليوم الوطني",
      subtitle: "10% off every in-stock device, in store and online.",
      subtitleAr: "خصم 10% على كل الأجهزة المتوفرة، في المتجر وعبر الإنترنت.",
      ctaLabel: "Shop now",
      ctaLabelAr: "تسوّق الآن",
      href: SHOP_DEALS,
      theme: "red",
      showCountdown: true,
      salePercent: "10",
    },
  },
  {
    key: "shopping-festival",
    label: "Dubai Shopping Festival",
    approximate: true,
    ranges: listed({
      2026: ["2026-12-04T00:00", "2027-01-10T23:59"],
      2027: ["2027-12-03T00:00", "2028-01-09T23:59"],
    }),
    values: {
      eyebrow: "Dubai Shopping Festival",
      eyebrowAr: "مهرجان دبي للتسوق",
      title: "Festival deals on graded tech",
      titleAr: "عروض المهرجان على الأجهزة المصنّفة",
      subtitle: "Price drops on phones, laptops and tablets.",
      subtitleAr: "تخفيضات على الهواتف واللابتوبات والأجهزة اللوحية.",
      ctaLabel: "Shop the deals",
      ctaLabelAr: "تسوّق العروض",
      href: SHOP_DEALS,
      theme: "red",
      showCountdown: false,
      salePercent: "",
    },
  },
  {
    key: "new-year",
    label: "New Year",
    approximate: false,
    ranges: everyYear("12-26T00:00", "01-02T23:59", true),
    values: {
      eyebrow: "New Year",
      eyebrowAr: "رأس السنة",
      title: "New year, new device",
      titleAr: "سنة جديدة، جهاز جديد",
      subtitle: "Graded phones, tablets and laptops, up to 6 months’ warranty.",
      subtitleAr: "هواتف وأجهزة لوحية وحواسيب مصنّفة، وضمان يصل إلى 6 أشهر.",
      ctaLabel: "Shop now",
      ctaLabelAr: "تسوّق الآن",
      href: "/shop",
      theme: "dark",
      showCountdown: false,
      salePercent: "",
    },
  },
  {
    key: "ramadan",
    label: "Ramadan",
    approximate: true,
    ranges: listed({
      2027: ["2027-02-05T00:00", "2027-03-08T23:59"],
      2028: ["2028-01-25T00:00", "2028-02-25T23:59"],
    }),
    values: {
      eyebrow: "Ramadan",
      eyebrowAr: "رمضان",
      title: "Ramadan Kareem",
      titleAr: "رمضان كريم",
      subtitle: "Checked, graded devices with up to 6 months’ warranty.",
      subtitleAr: "أجهزة مفحوصة ومصنّفة بضمان يصل إلى 6 أشهر.",
      ctaLabel: "Shop now",
      ctaLabelAr: "تسوّق الآن",
      href: "/shop",
      theme: "dark",
      showCountdown: false,
      salePercent: "",
    },
  },
  {
    key: "eid-al-fitr",
    label: "Eid Al Fitr",
    approximate: true,
    ranges: listed({
      2027: ["2027-03-09T00:00", "2027-03-12T23:59"],
      2028: ["2028-02-26T00:00", "2028-02-29T23:59"],
    }),
    values: {
      eyebrow: "Eid Al Fitr",
      eyebrowAr: "عيد الفطر",
      title: "Eid Mubarak! Gifts that last",
      titleAr: "عيد مبارك! هدايا تدوم",
      subtitle: "Graded devices, free to collect in Sharjah.",
      subtitleAr: "أجهزة مصنّفة، واستلام مجاني من متجرنا بالشارقة.",
      ctaLabel: "Shop now",
      ctaLabelAr: "تسوّق الآن",
      href: "/shop",
      theme: "red",
      showCountdown: false,
      salePercent: "",
    },
  },
  {
    key: "mothers-day",
    label: "Mother’s Day",
    approximate: false,
    ranges: everyYear("03-14T00:00", "03-21T23:59"),
    values: {
      eyebrow: "Mother’s Day",
      eyebrowAr: "عيد الأم",
      title: "A gift she’ll use every day",
      titleAr: "هدية تستخدمها كل يوم",
      subtitle: "Graded devices with up to 6 months’ warranty.",
      subtitleAr: "أجهزة مصنّفة بضمان يصل إلى 6 أشهر.",
      ctaLabel: "Shop now",
      ctaLabelAr: "تسوّق الآن",
      href: "/shop",
      theme: "light",
      showCountdown: false,
      salePercent: "",
    },
  },
  {
    key: "eid-al-adha",
    label: "Eid Al Adha",
    approximate: true,
    ranges: listed({
      2027: ["2027-05-15T00:00", "2027-05-19T23:59"],
      2028: ["2028-05-04T00:00", "2028-05-08T23:59"],
    }),
    values: {
      eyebrow: "Eid Al Adha",
      eyebrowAr: "عيد الأضحى",
      title: "Celebrate Eid with a new device",
      titleAr: "احتفل بالعيد بجهاز جديد",
      subtitle: "Checked, graded and ready to gift.",
      subtitleAr: "أجهزة مفحوصة ومصنّفة وجاهزة للإهداء.",
      ctaLabel: "Shop now",
      ctaLabelAr: "تسوّق الآن",
      href: "/shop",
      theme: "red",
      showCountdown: false,
      salePercent: "",
    },
  },
  {
    key: "back-to-school",
    label: "Back to school",
    approximate: true,
    ranges: everyYear("08-10T00:00", "09-15T23:59"),
    values: {
      eyebrow: "Back to school",
      eyebrowAr: "العودة إلى المدارس",
      title: "Ready for the new term",
      titleAr: "جاهزون للعام الدراسي الجديد",
      subtitle: "Graded laptops and tablets for class.",
      subtitleAr: "لابتوبات وأجهزة لوحية مصنّفة للدراسة.",
      ctaLabel: "Shop now",
      ctaLabelAr: "تسوّق الآن",
      href: "/shop",
      theme: "light",
      showCountdown: false,
      salePercent: "",
    },
  },
];

/**
 * The campaign calendar: each preset with the dates of its next run (or the
 * one running now), earliest first. A preset whose dates have all passed is
 * left out until the table is extended.
 */
export function bannerPresets(now = new Date()): BannerPreset[] {
  const year = now.getUTCFullYear();
  const years = [year - 1, year, year + 1];
  return PRESETS.flatMap((spec): BannerPreset[] => {
    const next = spec.ranges(years).find(([, end]) => (parseUaeDateTime(end)?.getTime() ?? 0) > now.getTime());
    if (!next) return [];
    return [{ key: spec.key, label: spec.label, approximate: spec.approximate, values: { ...spec.values, startsAt: next[0], endsAt: next[1] } }];
  }).sort((a, b) => a.values.startsAt.localeCompare(b.values.startsAt));
}
