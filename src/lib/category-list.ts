/**
 * Shop categories as the storefront and admin see them. The list itself
 * lives in the database (Admin → Categories); this module holds the shape,
 * the starting set, icon options, presets, and label helpers that work in
 * client and server code.
 */

export const CATEGORY_ICON_OPTIONS = [
  { key: "", label: "Auto" },
  { key: "smartphone", label: "Phone" },
  { key: "tablet", label: "Tablet" },
  { key: "laptop", label: "Laptop" },
  { key: "monitor", label: "Monitor" },
  { key: "keyboard", label: "Peripherals" },
  { key: "charger", label: "Charger" },
  { key: "cable", label: "Cable" },
  { key: "parts", label: "Parts" },
  { key: "memory", label: "RAM" },
  { key: "storage", label: "Storage" },
  { key: "watch", label: "Watch" },
  { key: "headphones", label: "Audio" },
  { key: "gamepad", label: "Gaming" },
  { key: "camera", label: "Camera" },
  { key: "boxes", label: "Bundles" },
  { key: "package", label: "Accessories" },
  { key: "tag", label: "Deals" },
  { key: "sparkles", label: "Featured" },
  { key: "grid", label: "Grid" },
] as const;

export type CategoryIconKey = (typeof CATEGORY_ICON_OPTIONS)[number]["key"];

export const CATEGORY_HOME_LIMIT_MIN = 4;
export const CATEGORY_HOME_LIMIT_MAX = 16;
export const CATEGORY_HOME_LIMIT_DEFAULT = 8;

export type CategoryInfo = {
  key: string;
  name: string;
  nameAr: string | null;
  icon?: string | null;
  description?: string | null;
  descriptionAr?: string | null;
  badge?: string | null;
  badgeAr?: string | null;
  visible: boolean;
  showOnHome: boolean;
  showInFooter?: boolean;
  showHomeSection?: boolean;
  homeLimit?: number;
  image: string | null;
};

export type CategoryPreset = {
  name: string;
  nameAr: string;
  key: string;
  icon: CategoryIconKey;
  description: string;
  descriptionAr: string;
};

/** One-click tech-store section starters shown in Admin → Categories. */
export const TECH_CATEGORY_PRESETS: CategoryPreset[] = [
  {
    name: "Computer Accessories",
    nameAr: "إكسسوارات الكمبيوتر",
    key: "computer-accessories",
    icon: "keyboard",
    description: "Keyboards, mice, docks, stands and laptop hubs tested and ready to plug in.",
    descriptionAr: "لوحات مفاتيح وفأرات ومحاور توصيل وحوامل كمبيوتر مفحوصة وجاهزة للعمل.",
  },
  {
    name: "Chargers & Power",
    nameAr: "الشواحن والطاقة",
    key: "chargers",
    icon: "charger",
    description: "Original fast chargers, GaN adapters, MagSafe pads and power banks.",
    descriptionAr: "شواحن سريعة أصلية ومحولات طاقة وشواحن لاسلكية وبنوك طاقة.",
  },
  {
    name: "Mobile Parts",
    nameAr: "قطع غيار الهواتف",
    key: "mobile-parts",
    icon: "parts",
    description: "Tested replacement screens, batteries, charging ports and internal components.",
    descriptionAr: "شاشات وبطاريات ومنافذ شحن وقطع غيار هواتف أصلية ومفحوصة.",
  },
  {
    name: "Cables & Adapters",
    nameAr: "الكابلات والمحولات",
    key: "cables-adapters",
    icon: "cable",
    description: "USB-C, Lightning, HDMI and DisplayPort cables and multi-port adapters.",
    descriptionAr: "كابلات USB-C ولايتنينج وHDMI ومحولات متعددة المنافذ.",
  },
  {
    name: "Storage & Memory",
    nameAr: "التخزين والذاكرة",
    key: "storage-memory",
    icon: "storage",
    description: "NVMe SSDs, external drives, memory cards and laptop RAM upgrades.",
    descriptionAr: "أقراص SSD وذاكرة RAM ووحدات تخزين خارجية.",
  },
  {
    name: "Monitors & Displays",
    nameAr: "الشاشات",
    key: "monitors",
    icon: "monitor",
    description: "4K, ultrawide and office monitors inspected for crisp colour and zero dead pixels.",
    descriptionAr: "شاشات بدقة عالية وللمكاتب مفحوصة لضمان وضوح الألوان.",
  },
  {
    name: "Audio & Headphones",
    nameAr: "الصوتيات والسماعات",
    key: "audio",
    icon: "headphones",
    description: "Wireless earbuds, noise-cancelling headphones and desktop speakers.",
    descriptionAr: "سماعات لاسلكية وسماعات عازلة للضوضاء ومكبرات صوت.",
  },
  {
    name: "Gaming & Consoles",
    nameAr: "الألعاب والمنصات",
    key: "gaming",
    icon: "gamepad",
    description: "Consoles, controllers and gaming accessories inspected and warranty-backed.",
    descriptionAr: "أجهزة ألعاب ويد تحكم وإكسسوارات مفحوصة مع ضمان.",
  },
];

/** The categories a new database starts with (the shop's original six). */
export const DEFAULT_CATEGORIES: CategoryInfo[] = [
  { key: "iphone", name: "iPhone", nameAr: "آيفون" },
  { key: "android-phones", name: "Android Phones", nameAr: "هواتف أندرويد" },
  { key: "ipad", name: "iPad", nameAr: "آيباد" },
  { key: "laptops", name: "Laptops", nameAr: "أجهزة لابتوب" },
  { key: "smartwatches", name: "Smartwatches", nameAr: "ساعات ذكية" },
  { key: "accessories", name: "Accessories", nameAr: "إكسسوارات" },
].map((category) => ({
  ...category,
  icon: null,
  description: null,
  descriptionAr: null,
  badge: null,
  badgeAr: null,
  visible: true,
  showOnHome: true,
  showInFooter: true,
  showHomeSection: false,
  homeLimit: CATEGORY_HOME_LIMIT_DEFAULT,
  image: null,
}));

/** "gaming-pcs" → "Gaming pcs", for a product whose category was removed. */
function prettifyKey(key: string): string {
  const words = key.replace(/[-_]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : key;
}

/** The category's name in the given language (Arabic falls back to English). */
export function categoryLabelIn(categories: CategoryInfo[], key: string, locale: string = "en"): string {
  const category = categories.find((entry) => entry.key === key);
  if (!category) return prettifyKey(key);
  return locale === "ar" && category.nameAr ? category.nameAr : category.name;
}

/** Optional custom description for a category in the given language (Arabic falls back to English). */
export function categoryDescriptionIn(categories: CategoryInfo[], key: string, locale: string = "en"): string | null {
  const category = categories.find((entry) => entry.key === key);
  if (!category) return null;
  const text = locale === "ar" ? (category.descriptionAr || category.description) : category.description;
  return text?.trim() || null;
}

/** Optional badge for a category in the given language (Arabic falls back to English). */
export function categoryBadgeIn(categories: CategoryInfo[], key: string, locale: string = "en"): string | null {
  const category = categories.find((entry) => entry.key === key);
  if (!category) return null;
  const text = locale === "ar" ? (category.badgeAr || category.badge) : category.badge;
  return text?.trim() || null;
}

/** A URL-safe key from an English name: "Gaming PCs & Monitors" → "gaming-pcs-monitors". */
export function categoryKeyFromName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

/** Validates an icon key against the curated list. Empty string returns null (auto). */
export function cleanCategoryIcon(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  return CATEGORY_ICON_OPTIONS.some((option) => option.key === trimmed) ? trimmed : null;
}

/** Clamps the number of products shown in a dedicated home section. */
export function clampCategoryHomeLimit(raw: string | number | null | undefined): number {
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? ""), 10);
  if (!Number.isFinite(n)) return CATEGORY_HOME_LIMIT_DEFAULT;
  return Math.min(CATEGORY_HOME_LIMIT_MAX, Math.max(CATEGORY_HOME_LIMIT_MIN, Math.round(n)));
}

/** Only our own uploads or https images — never javascript: or data: URLs. */
export function cleanCategoryImage(value: string, maxLength = 500): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) return trimmed;
  return null;
}

/** A category's own landing page. */
export function categoryHref(base: string, key: string): string {
  return `${base}/category/${encodeURIComponent(key)}`;
}
