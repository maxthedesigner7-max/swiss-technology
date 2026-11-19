/**
 * Plain-language checks on a campaign banner while it is being written
 * (Admin → Banners): is the headline short, can the headline and button be
 * read in the few seconds a slide stays, is the photo big enough. Pure, so the form can run them as you type.
 */
import { FILL_FROM, FILL_TO } from "@/lib/hero-photo-fit";
import { HERO_READABLE_WORDS, HERO_SLIDE_MS, wordCount } from "@/lib/hero-slides";

/** A headline this short is read at a glance. */
export const HEADLINE_MAX_WORDS = 8;
/** A photo narrower than this looks soft on 2× phone screens and big screens. */
export const PHOTO_MIN_WIDTH = 1000;
/** The size to aim for. */
export const PHOTO_GOOD_WIDTH = 1200;

export type BannerCheck = { level: "ok" | "warn" | "info"; text: string };

export type BannerCheckInput = {
  eyebrow: string;
  title: string;
  titleAr: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  /** Measured in the browser for our own photos; null when unknown (another site's photo, or not loaded yet). */
  imageSize: { width: number; height: number } | null;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function bannerChecks(input: BannerCheckInput): BannerCheck[] {
  const checks: BannerCheck[] = [];

  const headline = wordCount(input.title);
  if (headline > HEADLINE_MAX_WORDS) {
    checks.push({
      level: "warn",
      text: `The headline is ${headline} words. About ${HEADLINE_MAX_WORDS} or fewer reads at a glance, and on phones it is cut off after three lines.`,
    });
  } else if (headline > 0) {
    checks.push({ level: "ok", text: `Headline: ${plural(headline, "word")}.` });
  }

  if (!input.titleAr.trim() && headline > 0) {
    checks.push({ level: "warn", text: "No Arabic headline: Arabic visitors will see the English one." });
  }

  // A slide stays only a few seconds, so what must be read is the headline and the button; the rest is skimmed.
  const stay = HERO_SLIDE_MS / 1000;
  const mustRead = wordCount(input.title, input.ctaLabel);
  const everything = wordCount(input.eyebrow, input.title, input.subtitle, input.ctaLabel);
  if (mustRead > HERO_READABLE_WORDS) {
    // A headline that is already too long has been flagged above; don't say the same thing twice.
    if (headline <= HEADLINE_MAX_WORDS) {
      checks.push({
        level: "warn",
        text: `The headline and button are ${mustRead} words. A slide stays ${stay} seconds on computers, which is about ${HERO_READABLE_WORDS} words of reading, so shorten them.`,
      });
    }
  } else if (mustRead > 0) {
    const skimmed = everything - mustRead;
    checks.push({
      level: "ok",
      text:
        `A slide stays ${stay} seconds on computers: the headline and button (${plural(mustRead, "word")}) can be read in that time.` +
        (everything > HERO_READABLE_WORDS && skimmed > 0 ? ` The other ${plural(skimmed, "word")} will mostly be skimmed, so keep the message in the headline.` : ""),
    });
  }

  if (!input.image) {
    checks.push({
      level: "info",
      text: "No photo. If this banner shows first, the home page puts a photo of its best-reduced device on it, so the page paints quickly.",
    });
  } else if (input.imageSize) {
    const { width, height } = input.imageSize;
    if (width < PHOTO_MIN_WIDTH) {
      checks.push({
        level: "warn",
        text: `The photo is ${width} px wide. Under ${PHOTO_MIN_WIDTH} px it looks soft on phones and big screens; ${PHOTO_GOOD_WIDTH} px or more is best.`,
      });
    } else {
      checks.push({ level: "ok", text: `Photo: ${width} × ${height} px, sharp enough.` });
    }
    const ratio = width / height;
    if (ratio < FILL_FROM || ratio > FILL_TO) {
      checks.push({
        level: "info",
        text: `This photo is ${ratio.toFixed(2)} times as wide as it is tall, so it shows whole on a plain panel instead of filling the banner. Between ${FILL_FROM} and ${FILL_TO} times fills it.`,
      });
    }
  }

  return checks;
}
