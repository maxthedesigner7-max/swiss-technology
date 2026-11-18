/**
 * Canonical address and language twins for a storefront page. Every page
 * names itself as canonical (so filtered or tracked URLs fold into it) and
 * points search engines at its English and Arabic versions.
 */
export function alternatesFor(path: string, locale: "en" | "ar") {
  const clean = path === "/" ? "" : path;
  const en = clean || "/";
  const ar = `/ar${clean}`;
  return {
    canonical: locale === "ar" ? ar : en,
    languages: { en, ar, "x-default": en },
  };
}

/** The shop's public address, without a trailing slash. NEXT_PUBLIC_SITE_URL is compiled into the build. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

/** A full address for a site path. Pasted https photo addresses pass through unchanged. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/** The branded picture link previews show for pages without one of their own (public/og-image.jpg). */
export const DEFAULT_SHARE_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Swiss Technology: certified pre-owned iPhones, iPads and laptops",
};

/**
 * A product photo for link previews (WhatsApp, Instagram, Facebook). Our own
 * photos go through the image optimizer at up to 1200px wide: admin uploads
 * can be phone-camera size, and messaging apps drop preview images that are
 * too large. Crawlers that don't ask for WebP get a JPEG. Pasted https photos
 * can't be optimized, so they're used as they are.
 */
export function shareImageUrl(src: string): string {
  if (/^https?:\/\//i.test(src)) return src;
  return absoluteUrl(`/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`);
}

/** Cuts text to about `max` characters at a word boundary, for preview descriptions. */
export function clipText(text: string, max = 180): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:!?—–-]+$/, "")}…`;
}
