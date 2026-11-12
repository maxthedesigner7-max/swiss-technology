/**
 * Shared rules for the home page campaign banners (Admin → Banners): the
 * themes, field limits, how a banner's dates read in UAE time, and the ready
 * made seasonal presets. No database access here, so client code can use it.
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

/**
 * Seasonal starting points for the add form. The dates are this year's,
 * or next year's once this year's have passed. Everything stays editable.
 */
export function bannerPresets(now = new Date()): BannerPreset[] {
  const year = (endMonthDay: string) => {
    const thisYear = now.getUTCFullYear();
    return parseUaeDateTime(`${thisYear}-${endMonthDay}`)! > now ? thisYear : thisYear + 1;
  };
  const whiteFriday = year("11-30T23:59");
  const nationalDay = year("12-03T23:59");
  return [
    {
      key: "white-friday",
      label: "White Friday",
      values: {
        eyebrow: "White Friday",
        eyebrowAr: "الجمعة البيضاء",
        title: "White Friday deals on graded tech",
        titleAr: "عروض الجمعة البيضاء على الأجهزة المصنّفة",
        subtitle: "10% off every in-stock device — iPhones, iPads, laptops and more.",
        subtitleAr: "خصم 10% على كل الأجهزة المتوفرة — آيفون وآيباد ولابتوب والمزيد.",
        ctaLabel: "Shop the deals",
        ctaLabelAr: "تسوّق العروض",
        href: "/shop?deals=1&sort=discount",
        theme: "dark",
        showCountdown: true,
        salePercent: "10",
        startsAt: `${whiteFriday}-11-26T00:00`,
        endsAt: `${whiteFriday}-11-30T23:59`,
      },
    },
    {
      key: "national-day",
      label: "UAE National Day",
      values: {
        eyebrow: "Eid Al Etihad",
        eyebrowAr: "عيد الاتحاد",
        title: "Celebrate UAE National Day",
        titleAr: "احتفل معنا باليوم الوطني",
        subtitle: "10% off every in-stock device, in our Sharjah store and online.",
        subtitleAr: "خصم 10% على كل الأجهزة المتوفرة، في متجرنا بالشارقة وعبر الإنترنت.",
        ctaLabel: "Shop now",
        ctaLabelAr: "تسوّق الآن",
        href: "/shop?deals=1&sort=discount",
        theme: "red",
        showCountdown: true,
        salePercent: "10",
        startsAt: `${nationalDay}-11-30T00:00`,
        endsAt: `${nationalDay}-12-03T23:59`,
      },
    },
  ];
}
