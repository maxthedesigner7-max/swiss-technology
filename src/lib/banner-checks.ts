/**
 * Plain-language checks on a campaign banner while it is being written
 * (Admin → Banners): is the headline short, is there time to read the text,
 * is the photo big enough. Pure, so the form can run them as you type.
 */
import { FILL_FROM, FILL_TO } from "@/lib/hero-photo-fit";
import { dwellMs, HERO_MAX_DWELL_MS, wordCount } from "@/lib/hero-slides";

/** A headline this short is read at a glance. */
export const HEADLINE_MAX_WORDS = 8;
/** A photo narrower than this looks soft on 2× phone screens and big screens. */
export const PHOTO_MIN_WIDTH = 1000;
/** The size to aim for. */
export const PHOTO_GOOD_WIDTH = 1200;
/** Seconds a slide keeps for looking at its photo, on top of reading the text (see `dwellMs`). */
const PHOTO_LOOK_SECONDS = 3;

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

  const words = wordCount(input.eyebrow, input.title, input.subtitle, input.ctaLabel);
  if (words > 0) {
    // About 3 words a second to read, and a moment for the photo, must fit the longest a slide stays.
    if (words / 3 + PHOTO_LOOK_SECONDS > HERO_MAX_DWELL_MS / 1000) {
      checks.push({
        level: "warn",
        text: `${plural(words, "word")} in all take about ${Math.ceil(words / 3)} seconds to read. With a moment for the photo that is more than the ${HERO_MAX_DWELL_MS / 1000} seconds a slide stays, so shorten the text.`,
      });
    } else {
      checks.push({ level: "ok", text: `Stays on screen about ${Math.round(dwellMs(words) / 1000)} seconds on computers, long enough to read it.` });
    }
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
