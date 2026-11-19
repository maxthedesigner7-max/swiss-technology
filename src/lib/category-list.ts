/**
 * Shop categories as the storefront and admin see them. The list itself
 * lives in the database (Admin → Categories); this module holds the shape,
 * the starting set, and label helpers that work in client and server code.
 */

export type CategoryInfo = {
  key: string;
  name: string;
  nameAr: string | null;
  visible: boolean;
  showOnHome: boolean;
  image: string | null;
};

/** The categories a new database starts with (the shop's original six). */
export const DEFAULT_CATEGORIES: CategoryInfo[] = [
  { key: "iphone", name: "iPhone", nameAr: "آيفون" },
  { key: "android-phones", name: "Android Phones", nameAr: "هواتف أندرويد" },
  { key: "ipad", name: "iPad", nameAr: "آيباد" },
  { key: "laptops", name: "Laptops", nameAr: "أجهزة لابتوب" },
  { key: "smartwatches", name: "Smartwatches", nameAr: "ساعات ذكية" },
  { key: "accessories", name: "Accessories", nameAr: "إكسسوارات" },
].map((category) => ({ ...category, visible: true, showOnHome: true, image: null }));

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

/** A URL-safe key from an English name: "Gaming PCs & Monitors" → "gaming-pcs-monitors". */
export function categoryKeyFromName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

/** A category's own landing page. */
export function categoryHref(base: string, key: string): string {
  return `${base}/category/${encodeURIComponent(key)}`;
}
