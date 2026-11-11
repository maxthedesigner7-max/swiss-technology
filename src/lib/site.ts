export const SITE = {
  name: "Swiss Technology",
  tagline: "Certified Pre-Owned",
  description:
    "Buy quality-checked used iPhones, iPads, laptops and more in the UAE. Every device is inspected and graded before listing.",
  phone: "+971 56 789 4691",
  phoneHref: "+971567894691",
  whatsapp: "971567894691",
  email: "office.swisstechnology@gmail.com",
  street: "Shop No. A4, Smart Orbit Electronic Market, Industrial Area 2",
  city: "Sharjah",
  country: "United Arab Emirates",
  currency: "AED",
  trn: "", // VAT registration number — shown on invoices once issued
  hours: [
    { days: "Saturday – Thursday", time: "10:00 – 21:00" },
    { days: "Friday", time: "14:00 – 21:00" },
  ],
  // The market's Google Maps listing: "Smart Orbit Electronics LLC", 71 St,
  // Industrial Area 2, Sharjah (Plus Code 8C85+8P). The place ID opens that exact
  // listing; the query is what Maps searches for if the ID ever stops resolving.
  // The feature ID and coordinates are the same listing, as the embedded map needs them.
  maps: {
    listing: "Smart Orbit Electronics LLC",
    query: "Smart Orbit Electronics LLC, Sharjah",
    placeId: "ChIJ6Y75kuBZXz4R9IuckXgAJOI",
    featureId: "0x3e5f59e092f98ee9:0xe2240078919c8bf4",
    lat: 25.3157825,
    lng: 55.4092746,
  },
} as const;

/** Opens the store's Google Maps listing (photos, hours, the pin). */
export const MAPS_PLACE_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  SITE.maps.query,
)}&query_place_id=${SITE.maps.placeId}`;

/** Starts directions to the store from wherever the customer is; opens the Maps app on phones. */
export const MAPS_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  SITE.maps.query,
)}&destination_place_id=${SITE.maps.placeId}`;

/**
 * An embeddable map of the store's listing, labelled in the page's language.
 * Google's "Embed a map" format, which needs no API key. The page's
 * Content-Security-Policy must allow frames from www.google.com.
 */
export function mapsEmbedUrl(lang: "en" | "ar"): string {
  const { lat, lng, featureId, listing } = SITE.maps;
  return (
    "https://www.google.com/maps/embed?pb=" +
    `!1m18!1m12!1m3!1d1500!2d${lng}!3d${lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1` +
    `!3m3!1m2!1s${encodeURIComponent(featureId)}!2s${encodeURIComponent(listing)}` +
    `!5e0!3m2!1s${lang}!2sae!4v1762770000000!5m2!1s${lang}!2sae`
  );
}

export type CategoryKey =
  | "iphone"
  | "android-phones"
  | "ipad"
  | "laptops"
  | "smartwatches"
  | "accessories";

export const CATEGORIES: {
  key: CategoryKey;
  label: string;
  blurb: string;
}[] = [
  { key: "iphone", label: "iPhone", blurb: "Pro, Plus, mini and SE models" },
  { key: "android-phones", label: "Android Phones", blurb: "Samsung, Google and more" },
  { key: "ipad", label: "iPad", blurb: "Air, Pro and standard iPads" },
  { key: "laptops", label: "Laptops", blurb: "MacBooks and Windows laptops" },
  { key: "smartwatches", label: "Smartwatches", blurb: "Apple Watch and Android wear" },
  { key: "accessories", label: "Accessories", blurb: "Audio, chargers and add-ons" },
];

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);

export function categoryLabel(key: string): string {
  return CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

export const CONDITIONS = ["Like New", "Excellent", "Good", "Fair"] as const;

/** Budget bands for the shop's price filter and the home page (prices are whole AED). */
export const PRICE_BANDS = [
  { key: "under-1000", min: 0, max: 999 },
  { key: "1000-2500", min: 1000, max: 2499 },
  { key: "2500-5000", min: 2500, max: 4999 },
  { key: "5000-plus", min: 5000, max: null },
] as const;

export type PriceBandKey = (typeof PRICE_BANDS)[number]["key"];

export function priceBand(key: string | undefined) {
  return PRICE_BANDS.find((band) => band.key === key);
}

export function inPriceBand(price: number, band: (typeof PRICE_BANDS)[number]): boolean {
  return price >= band.min && (band.max === null || price <= band.max);
}

export const CONDITION_STYLES: Record<string, string> = {
  "Like New": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  Excellent: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  Good: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  Fair: "bg-orange-50 text-orange-700 ring-1 ring-orange-200",
};

export const ORDER_STATUSES = ["pending", "reserved", "confirmed", "completed", "cancelled"] as const;

// Statuses that count as money in the bank (booked revenue).
export const ORDER_REVENUE_STATUSES = ["confirmed", "completed"] as const;

// Statuses that still need attention from staff.
export const ORDER_OPEN_STATUSES = ["pending", "reserved"] as const;

export const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  reserved: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  confirmed: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  completed: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  cancelled: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
};

export const FULFILLMENT_OPTIONS = [
  { value: "delivery", label: "Deliver to my address" },
  { value: "pickup", label: "Pick up from the store" },
] as const;

export const PAYMENT_OPTIONS = [
  { value: "cash-on-delivery", label: "Cash on delivery" },
  { value: "pay-in-store", label: "Pay at the store" },
  { value: "bank-transfer", label: "Bank transfer" },
] as const;

export function fulfillmentLabel(value: string): string {
  return FULFILLMENT_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function paymentLabel(value: string): string {
  return PAYMENT_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export const DELIVERY_FEE = 25;
export const FREE_DELIVERY_OVER = 1000;

export function deliveryFeeFor(subtotal: number, fulfillment: string): number {
  if (fulfillment === "pickup") return 0;
  return subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;
}

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${SITE.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function productWhatsAppMessage(name: string, price: number): string {
  return `Hi Swiss Technology, I'm interested in the ${name} (AED ${price.toLocaleString("en-AE")}). Is it still available?`;
}

/* ---------------------------------------------------------------- *
 * Order operations: payment, fulfilment, returns, VAT
 * ---------------------------------------------------------------- */

export const PAYMENT_STATUSES = [
  "unpaid",
  "cod-pending",
  "paid",
  "partially-refunded",
  "refunded",
] as const;

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: "Unpaid",
  "cod-pending": "COD pending",
  paid: "Paid",
  "partially-refunded": "Partly refunded",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_STYLES: Record<string, string> = {
  unpaid: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  "cod-pending": "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  "partially-refunded": "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  refunded: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
};

export function paymentStatusLabel(value: string): string {
  return PAYMENT_STATUS_LABELS[value] ?? value;
}

export function paymentStatusForMethod(method: string): string {
  return method === "cash-on-delivery" ? "cod-pending" : "unpaid";
}

export const FULFILMENT_STATUSES = ["unfulfilled", "packed", "shipped", "delivered", "collected"] as const;

export const FULFILMENT_STATUS_LABELS: Record<string, string> = {
  unfulfilled: "Unfulfilled",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  collected: "Collected in store",
};

export const FULFILMENT_STATUS_STYLES: Record<string, string> = {
  unfulfilled: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  packed: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  shipped: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  collected: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
};

export function fulfilmentStatusLabel(value: string): string {
  return FULFILMENT_STATUS_LABELS[value] ?? value;
}

export const CARRIERS = ["Own driver", "Aramex", "Emirates Post", "SMSA", "DHL", "Store pickup"] as const;

export const RETURN_REASONS = [
  "Changed mind",
  "Faulty on arrival",
  "Not as described",
  "Wrong item delivered",
  "Damaged in transit",
  "Other",
] as const;

export const RETURN_STATUSES = ["requested", "received", "refunded", "rejected"] as const;

export const RETURN_STATUS_LABELS: Record<string, string> = {
  requested: "Requested",
  received: "Received back",
  refunded: "Refunded",
  rejected: "Rejected",
};

export const RETURN_STATUS_STYLES: Record<string, string> = {
  requested: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  received: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  refunded: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  rejected: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
};

export function returnStatusLabel(value: string): string {
  return RETURN_STATUS_LABELS[value] ?? value;
}

// UAE VAT: catalogue prices are tax-inclusive, so invoices show the
// inclusive amount split into net + VAT.
export const VAT_RATE = 0.05;

export function vatBreakdown(gross: number): { net: number; vat: number } {
  const net = Math.round(gross / (1 + VAT_RATE));
  return { net, vat: gross - net };
}

const CITY_AR: Record<string, string> = {
  "abu dhabi": "أبوظبي",
  dubai: "دبي",
  sharjah: "الشارقة",
  ajman: "عجمان",
  "umm al quwain": "أم القيوين",
  "ras al khaimah": "رأس الخيمة",
  fujairah: "الفجيرة",
  "al ain": "العين",
};

/** The store's city as the page's language writes it (the setting is typed in English). */
export function cityName(city: string, locale: string): string {
  return locale === "ar" ? (CITY_AR[city.trim().toLowerCase()] ?? city) : city;
}

/** The same page in the other language, so switching doesn't send the shopper back to the home page. */
export function otherLanguagePath(pathname: string, locale: string): string {
  if (locale === "ar") return pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
  return pathname === "/" ? "/ar" : `/ar${pathname}`;
}
