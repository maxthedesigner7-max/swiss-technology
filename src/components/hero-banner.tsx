"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useCategoryLabel } from "@/components/categories-provider";
import { CampaignSlideBody, campaignSurface, HERO_PHOTO_BOX, HERO_PHOTO_SIZES, heroSlideLayout } from "@/components/campaign-slide";
import { HeroPhoto } from "@/components/hero-photo";
import { ArrowRightIcon, BatteryIcon, ChevronRightIcon, FlameIcon, PauseIcon, PlayIcon, SparkleIcon } from "@/components/icons";
import Image from "@/components/image";
import { useCopy } from "@/i18n/provider";
import type { CampaignBanner } from "@/lib/banner-config";
import { formatAED } from "@/lib/format";
import { CONDITION_STYLES } from "@/lib/site";

export type ProductSlide = {
  kind: "product";
  key: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  /** Battery health as a percentage ("96%"), for phones and watches. */
  battery: string | null;
  image: string;
  /** Width ÷ height of the photo when known (see `heroPhotoFit`). */
  imageRatio?: number | null;
};

/** A campaign banner from Admin → Banners. */
export type CampaignSlide = { kind: "campaign"; key: string; imageRatio?: number | null } & Omit<CampaignBanner, "id">;

export type HeroSlide = ProductSlide | CampaignSlide;

function slideName(slide: HeroSlide): string {
  return slide.kind === "product" ? slide.name : slide.title;
}

/** How long each slide shows before the next one comes in. */
const INTERVAL_MS = 6000;
/** At or below this many units a slide says "Only n left". */
const LOW_STOCK = 3;

/** Soft backgrounds the slides cycle through, like a retailer's campaign banners. */
const TINTS = ["#fdeceb", "#eef2f7", "#f7f0e4", "#e9f4ee", "#f0ecf8", "#e8f2fa"];

/** A media query as an external store: false on the server and while hydrating. */
function mediaStore(query: string) {
  return {
    subscribe(onChange: () => void) {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    get: () => window.matchMedia(query).matches,
  };
}
const reducedMotion = mediaStore("(prefers-reduced-motion: reduce)");
const phoneWidth = mediaStore("(max-width: 639.98px)");
const serverFalse = () => false;

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}
const subscribeNever = () => () => {};

/** Keyboard focus rather than a click (old browsers without :focus-visible count as keyboard). */
function focusVisible(element: EventTarget): boolean {
  try {
    return element instanceof Element && element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/**
 * The home page's banner slider.
 *
 * It moves on to the next slide every few seconds on every screen size, and
 * holds still only while someone is using it: a finger on it, the mouse over
 * it, keyboard focus inside it, the tab in the background or the banner
 * scrolled out of view. After a swipe, an arrow or a thumbnail it carries on
 * from the slide the visitor picked. Pause stops it until Play. Visitors who
 * asked their device for less motion start paused, with Play to start it.
 *
 * From the small-tablet width up it is one banner at a time (text on a soft
 * tint, photo beside it) that cross-fades, with a labelled thumbnail per slide
 * and Pause / Play underneath. On phones it is a row of swipeable cards with
 * the next one peeking in, photo on top, and dots with Pause / Play underneath.
 * Landscape photos fill their box and tall ones show whole on a plain panel,
 * never blurred or cut in half (see heroPhotoFit). Mirrored
 * for Arabic throughout.
 */
export function HeroBanner({ slides }: { slides: HeroSlide[] }) {
  const copy = useCopy();
  const t = copy.hero;
  const rtl = copy.dir === "rtl";
  const countdownLabels = { endsIn: t.endsIn, days: t.days, hours: t.hours, mins: t.mins, secs: t.secs };
  const count = slides.length;

  const motionOk = !useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, serverFalse);
  const phone = useSyncExternalStore(phoneWidth.subscribe, phoneWidth.get, serverFalse);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, serverFalse);
  /** Nothing moves before the page is interactive. */
  const ready = useSyncExternalStore(subscribeNever, () => true, serverFalse);

  const [index, setIndex] = useState(0);
  // Each of these holds the slideshow while true; it carries on once all are false.
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [inView, setInView] = useState(true);
  /** The visitor's Pause / Play choice. Until they make one, it plays unless they prefer less motion. */
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const scrollFrame = useRef(0);

  const playing = choice ? choice === "play" : motionOk;
  /** Entrance and zoom effects: larger screens only, and not in the server-rendered page (phones would see them jump when it hydrates). */
  const animate = ready && motionOk && !phone;
  const autoplay = ready && count > 1 && playing && !hovered && !touched && !keyboard && !hidden && inView;

  /**
   * Phones: scroll the row (sideways only, never the page) until card
   * `target` sits at its start. False when the row can't move that way, e.g.
   * the last card already shows as far as it can.
   */
  const scrollToCard = (target: number): boolean => {
    const track = trackRef.current;
    const card = track?.children[target] as HTMLElement | undefined;
    if (!track || !card) return false;
    const inset = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
    const box = track.getBoundingClientRect();
    const edge = card.getBoundingClientRect();
    const by = rtl ? edge.right - (box.right - inset) : edge.left - (box.left + inset);
    // Arabic rows scroll from 0 towards negative values.
    const max = track.scrollWidth - track.clientWidth;
    const [low, high] = rtl ? [-max, 0] : [0, max];
    const to = Math.min(high, Math.max(low, track.scrollLeft + by));
    if (Math.abs(to - track.scrollLeft) < 1) return false;
    track.scrollTo({ left: to, behavior: motionOk ? "smooth" : "auto" });
    return true;
  };

  /** Show slide `next` (wrapping round); the slideshow carries on from there. */
  const show = (next: number) => {
    const target = ((next % count) + count) % count;
    // On phones the row's scroll handler moves `index` along as the cards slide.
    if (phone && scrollToCard(target)) return;
    setIndex(target);
  };

  const advance = useEffectEvent(() => show(index + 1));

  // Restarts whenever the slide changes, so a swipe or click gets the full interval.
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(advance, INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, index]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.4), { threshold: [0, 0.4, 1] });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(scrollFrame.current), []);

  /** Phones: the card nearest the start of the row is the current one. */
  const onTrackScroll = () => {
    if (!phone) return;
    cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track) return;
      const edge = track.getBoundingClientRect()[rtl ? "right" : "left"];
      let best = 0;
      let distance = Infinity;
      Array.from(track.children).forEach((child, childIndex) => {
        const gap = Math.abs(child.getBoundingClientRect()[rtl ? "right" : "left"] - edge);
        if (gap < distance) {
          distance = gap;
          best = childIndex;
        }
      });
      setIndex(best);
    });
  };

  if (count === 0) return null;

  const toggle = () => setChoice(playing ? "pause" : "play");
  const toggleLabel = playing ? t.pause : t.play;
  const toggleIcon = (size: string) =>
    playing ? <PauseIcon className={size} /> : <PlayIcon className={`${size} rtl:-scale-x-100`} />;

  return (
    <div
      ref={rootRef}
      className="min-w-0"
      aria-roledescription="carousel"
      aria-label={t.carousel}
      style={{ ["--hero-interval" as string]: `${INTERVAL_MS}ms` }}
      onFocus={(event) => {
        if (focusVisible(event.target)) setKeyboard(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setKeyboard(false);
      }}
    >
      <div
        className="relative sm:touch-pan-y"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setHovered(false);
        }}
        onTouchStart={() => setTouched(true)}
        onTouchEnd={() => setTouched(false)}
        onTouchCancel={() => setTouched(false)}
        onKeyDown={(event) => {
          if (phone) return;
          if (event.key === "ArrowRight") show(index + (rtl ? -1 : 1));
          if (event.key === "ArrowLeft") show(index + (rtl ? 1 : -1));
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (phone) return;
          swipeStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        onPointerUp={(event) => {
          const start = swipeStart.current;
          swipeStart.current = null;
          if (!start || phone) return;
          const dx = event.clientX - start.x;
          if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
          show(index + ((dx < 0) !== rtl ? 1 : -1));
        }}
      >
        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          aria-live={autoplay ? "off" : "polite"}
          className="hero-track sm:relative sm:isolate sm:h-[340px] sm:overflow-hidden sm:rounded-lg lg:h-[380px]"
        >
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index;
            const live = phone || active;
            // Larger screens replay the text entrance each time a slide comes round.
            const rise = active && animate ? "animate-rise" : "";
            const zoom = active && animate;
            const campaign = slide.kind === "campaign" ? slide : null;
            const surface = campaign
              ? campaignSurface(campaign.theme, rtl).style
              : {
                  backgroundColor: TINTS[slideIndex % TINTS.length],
                  backgroundImage: `radial-gradient(120% 90% at ${rtl ? "100%" : "0%"} 0%, rgb(255 255 255 / 0.85) 0%, transparent 55%), radial-gradient(80% 70% at ${rtl ? "0%" : "100%"} 100%, rgb(225 12 12 / 0.07) 0%, transparent 60%)`,
                };
            return (
              <div
                key={slide.key}
                role="group"
                aria-roledescription="slide"
                aria-label={`${t.slideOf.replace("{n}", String(slideIndex + 1)).replace("{total}", String(count))}: ${slideName(slide)}`}
                aria-hidden={!live}
                inert={!live}
                className={`${heroSlideLayout(Boolean(slide.image))} overflow-hidden rounded-lg sm:absolute sm:inset-0 sm:rounded-none sm:transition-opacity sm:duration-700 sm:ease-out ${
                  active ? "sm:z-10 sm:opacity-100" : "sm:z-0 sm:opacity-0"
                }`}
                style={surface}
              >
                {campaign ? (
                  <CampaignSlideBody
                    key={active ? `on-${index}` : "off"}
                    banner={campaign}
                    ctaFallback={t.shopNow}
                    labels={countdownLabels}
                    rise={rise}
                    zoom={zoom}
                    preload={slideIndex === 0}
                  />
                ) : (
                  <ProductSlideBody slide={slide as ProductSlide} active={active} index={index} rise={rise} zoom={zoom} preload={slideIndex === 0} />
                )}
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => show(index - 1)}
              className="absolute start-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-md transition hover:scale-105 sm:grid"
              aria-label={t.previous}
            >
              <ChevronRightIcon className="h-5 w-5 -scale-x-100 rtl:scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => show(index + 1)}
              className="absolute end-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-md transition hover:scale-105 sm:grid"
              aria-label={t.next}
            >
              <ChevronRightIcon className="h-5 w-5 rtl:-scale-x-100" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <>
          {/* Phones: dots under the swipeable cards (the current one fills while it shows), then Pause / Play. */}
          <div className="flex items-center justify-center gap-0.5 pt-2.5 sm:hidden">
            {slides.map((slide, slideIndex) => {
              const active = slideIndex === index;
              return (
                <button
                  key={slide.key}
                  type="button"
                  aria-label={`${t.goTo.replace("{n}", String(slideIndex + 1))}: ${slideName(slide)}`}
                  aria-current={active ? "true" : undefined}
                  onClick={() => show(slideIndex)}
                  className="-my-2.5 grid h-11 w-6 place-items-center"
                >
                  <span
                    className={`relative block h-1.5 overflow-hidden rounded-full bg-zinc-300 transition-[width] duration-300 ${active ? "w-5" : "w-1.5"}`}
                  >
                    {active && <span key={`${index}-${autoplay}`} className={`absolute inset-0 bg-brand ${autoplay ? "hero-progress" : ""}`} />}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={toggle}
              aria-label={toggleLabel}
              className="-my-2.5 ms-1 grid h-11 w-8 place-items-center rounded-full text-ink-soft transition-colors hover:text-ink"
            >
              {toggleIcon("h-3.5 w-3.5")}
            </button>
          </div>

          {/* Larger screens: a labelled thumbnail per slide, then Pause / Play. */}
          <div className="mt-3 hidden items-stretch gap-2 sm:flex">
            <div className="grid min-w-0 flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
              {slides.map((slide, slideIndex) => {
                const active = slideIndex === index;
                const detail = slide.kind === "product" ? formatAED(slide.price) : (slide.eyebrow ?? slide.ctaLabel ?? t.shopNow);
                return (
                  <button
                    key={slide.key}
                    type="button"
                    aria-label={`${t.goTo.replace("{n}", String(slideIndex + 1))}: ${slideName(slide)} ${detail}`}
                    aria-current={active ? "true" : undefined}
                    onClick={() => show(slideIndex)}
                    className={`group relative flex min-w-0 items-center gap-2.5 overflow-hidden rounded-md border bg-white p-1.5 text-start transition-[border-color,box-shadow] duration-200 ${
                      active ? "border-ink shadow-sm" : "border-rule hover:border-zinc-400"
                    }`}
                  >
                    <span
                      className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded bg-surface max-md:mx-auto"
                      style={slide.kind === "campaign" && !slide.image ? campaignSurface(slide.theme, rtl).style : undefined}
                    >
                      {slide.image ? (
                        <Image src={slide.image} alt="" fill sizes="40px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                      ) : (
                        <SparkleIcon className={`h-5 w-5 ${slide.kind === "campaign" && slide.theme === "light" ? "text-brand" : "text-white"}`} />
                      )}
                    </span>
                    <span className="hidden min-w-0 md:block">
                      <span className={`block truncate text-xs font-bold rtl:text-right ${active ? "text-ink" : "text-ink-soft"}`} dir="auto">
                        {slideName(slide)}
                      </span>{" "}
                      <span className="block truncate text-xs text-muted">{detail}</span>
                    </span>
                    <span className="absolute inset-x-0 bottom-0 h-[3px]" aria-hidden="true">
                      {active && (
                        <span key={`${index}-${autoplay}`} className={`absolute inset-0 bg-brand ${autoplay ? "hero-progress" : ""}`} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={toggle}
              aria-label={toggleLabel}
              title={toggleLabel}
              className="grid w-11 shrink-0 place-items-center rounded-md border border-rule bg-white text-ink transition-colors hover:border-ink"
            >
              {toggleIcon("h-4 w-4")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** A featured product's slide: photo, grade, price and Shop now. */
function ProductSlideBody({
  slide,
  active,
  index,
  rise,
  zoom,
  preload,
}: {
  slide: ProductSlide;
  active: boolean;
  index: number;
  rise: string;
  zoom: boolean;
  preload: boolean;
}) {
  const copy = useCopy();
  const t = copy.hero;
  const categoryLabel = useCategoryLabel();
  const conditions = copy.conditions as Record<string, string>;
  const href = `${copy.base}/products/${slide.slug}`;
  const saving = slide.oldPrice && slide.oldPrice > slide.price ? slide.oldPrice - slide.price : 0;
  const saveLabel = t.save.replace("{amount}", formatAED(saving));

  // Grade, battery and low stock: on the photo on phones, beside the price on larger screens.
  const chips: ReactNode = (
    <>
      <span
        className={`rounded-sm px-1.5 py-0.5 text-[11px] font-extrabold uppercase rtl:tracking-normal ${
          CONDITION_STYLES[slide.condition]?.replace(/ring-1 ring-\S+/g, "") ?? "bg-white text-ink"
        }`}
      >
        {conditions[slide.condition] ?? slide.condition}
      </span>
      {slide.battery && (
        <span className="inline-flex items-center gap-1 rounded-sm bg-white px-1.5 py-0.5 text-[11px] font-bold text-ink">
          <BatteryIcon className="h-3.5 w-3.5" />
          <span className="sr-only">{copy.store.battery.replace("{pct}", "")}</span>
          <span dir="ltr">{slide.battery}</span>
        </span>
      )}
      {slide.stock <= LOW_STOCK && (
        <span className="inline-flex items-center gap-1 rounded-sm bg-white px-1.5 py-0.5 text-[11px] font-bold text-brand">
          <FlameIcon className="h-3 w-3" />
          {t.onlyLeft.replace("{n}", String(slide.stock))}
        </span>
      )}
    </>
  );

  return (
    <>
      <HeroPhoto src={slide.image} alt={slide.name} sizes={HERO_PHOTO_SIZES} ratio={slide.imageRatio} preload={preload} zoom={zoom} className={HERO_PHOTO_BOX}>
        <span className="absolute inset-x-2.5 bottom-2.5 flex flex-wrap gap-1.5 sm:hidden [&>*]:shadow-sm">{chips}</span>
        {saving > 0 && (
          <span className="absolute end-2.5 top-2.5 rounded-sm bg-brand px-2 py-0.5 text-[11px] font-bold text-white shadow-sm sm:hidden">
            {saveLabel}
          </span>
        )}
      </HeroPhoto>

      <div key={active ? `on-${index}` : "off"} className="flex flex-1 flex-col justify-center px-4 pb-4 pt-3 sm:px-12 sm:py-6 lg:px-14">
        <p className={`${rise} truncate text-[11px] font-bold uppercase tracking-[0.16em] text-brand rtl:tracking-normal sm:text-xs`}>
          {slide.brand} · {categoryLabel(slide.category)}
        </p>
        <h2
          className={`${rise} mt-1 line-clamp-2 text-[17px] font-extrabold leading-snug text-ink [--delay:70ms] [overflow-wrap:anywhere] rtl:text-right sm:mt-2 sm:text-3xl sm:leading-tight lg:text-[38px]`}
          dir="auto"
        >
          {slide.name}
        </h2>
        <p className={`${rise} mt-3 hidden flex-wrap items-center gap-1.5 [--delay:140ms] sm:flex`}>{chips}</p>
        {/* Phones: price and Shop now share one row. */}
        <div className={`${rise} mt-2.5 flex items-center justify-between gap-2 [--delay:210ms] sm:mt-3 sm:block`}>
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 sm:gap-x-2.5">
            <span className="whitespace-nowrap text-lg font-extrabold text-ink sm:text-2xl">{formatAED(slide.price)}</span>
            {saving > 0 && slide.oldPrice && (
              <>
                <span className="whitespace-nowrap text-xs text-muted line-through sm:text-sm">{formatAED(slide.oldPrice)}</span>
                <span className="rounded-sm bg-brand px-2 py-0.5 text-xs font-bold text-white max-sm:hidden">{saveLabel}</span>
              </>
            )}
          </p>
          <Link prefetch={false} href={href} className="btn-cta min-h-10 shrink-0 px-3.5 text-xs tracking-[0.1em] sm:hidden">
            {t.shopNow}
          </Link>
        </div>
        <div className={`${rise} mt-5 hidden flex-wrap items-center gap-4 [--delay:280ms] sm:flex`}>
          <Link prefetch={false} href={href} className="btn-cta">
            {t.shopNow}
          </Link>
          <Link prefetch={false} href={`${copy.base}/shop`} className="group inline-flex items-center gap-1 text-sm font-bold text-ink hover:text-brand">
            {t.shopAll}
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </>
  );
}
