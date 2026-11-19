"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { CampaignSlideBody, campaignSurface, heroSlideLayout } from "@/components/campaign-slide";
import { ChevronRightIcon, PauseIcon, PlayIcon, SparkleIcon } from "@/components/icons";
import Image from "@/components/image";
import { ProductSlideBody } from "@/components/product-slide";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";
import { HERO_MIN_DWELL_MS, type HeroSlide, slideDwellMs, slideStatKey } from "@/lib/hero-slides";
import { sendHeroEvents } from "@/lib/hero-stats";

function slideName(slide: HeroSlide): string {
  return slide.kind === "product" ? slide.name : slide.title;
}

/** Soft backgrounds the device slides cycle through, like a retailer's campaign banners. */
const TINTS = ["#fdeceb", "#eef2f7", "#f7f0e4", "#e9f4ee", "#f0ecf8", "#e8f2fa"];

function slideSurface(slide: HeroSlide, position: number, rtl: boolean) {
  if (slide.kind === "campaign") return campaignSurface(slide.theme, rtl).style;
  return {
    backgroundColor: TINTS[position % TINTS.length],
    backgroundImage: `radial-gradient(120% 90% at ${rtl ? "100%" : "0%"} 0%, rgb(255 255 255 / 0.85) 0%, transparent 55%), radial-gradient(80% 70% at ${rtl ? "0%" : "100%"} 100%, rgb(225 12 12 / 0.07) 0%, transparent 60%)`,
  };
}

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
// The same width Tailwind's `sm:` starts at (40rem), so the code and the stylesheet always agree.
const phoneWidth = mediaStore("(width < 40rem)");
/** Touch-first devices (phones, tablets): no mouse to hover with. */
const touchFirst = mediaStore("(hover: none) and (pointer: coarse)");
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

/** How much of a card must show before the "n / total" counter moves to it. */
const CARD_SHOWN = 0.6;
/** A slide counts as seen once it has been on screen this long. */
const SEEN_AFTER_MS = 1000;

/**
 * The home page's banner.
 *
 * Phones: the first slide is one steady card that never moves. Under it, a
 * row of up to three more cards swipes sideways, the next one peeking in, with
 * an "n / total" counter. Nothing changes by itself on a phone.
 *
 * From the small-tablet width up it is one slide at a time (text on a soft
 * tint, photo beside it), a labelled thumbnail per slide, arrows, and Pause /
 * Play. Slides take turns: the old one fades out, then the new one fades in,
 * so two lines of text are never on screen together. On a computer with a
 * mouse it moves on by itself after about as long as the slide takes to read
 * (6 to 10 seconds), and holds still while the mouse is over it, keyboard
 * focus is inside it, the tab is in the background or the banner is scrolled
 * out of view. The first time a visitor picks a slide themselves (an arrow, a
 * thumbnail, a swipe or the keyboard) it stops moving on its own for good,
 * until they press Play. Touch tablets and visitors who asked their device for
 * less motion start paused.
 *
 * Landscape photos fill their box and tall ones show whole on a plain panel,
 * never blurred or cut in half (see heroPhotoFit). Mirrored for Arabic
 * throughout. Each slide's views and clicks are counted anonymously (see
 * /api/hero) for Admin → Banners.
 */
export function HeroBanner({ slides }: { slides: HeroSlide[] }) {
  const copy = useCopy();
  const t = copy.hero;
  const rtl = copy.dir === "rtl";
  const countdownLabels = { endsIn: t.endsIn, days: t.days, hours: t.hours, mins: t.mins, secs: t.secs };
  const count = slides.length;

  const motionOk = !useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, serverFalse);
  const phone = useSyncExternalStore(phoneWidth.subscribe, phoneWidth.get, serverFalse);
  const touch = useSyncExternalStore(touchFirst.subscribe, touchFirst.get, serverFalse);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, serverFalse);
  /** Nothing moves before the page is interactive. */
  const ready = useSyncExternalStore(subscribeNever, () => true, serverFalse);

  /** Larger screens: the slide showing. */
  const [index, setIndex] = useState(0);
  /** Phones: the card in the swipe row that sits at its start. */
  const [railIndex, setRailIndex] = useState(0);
  // Each of these holds the slideshow while true; it carries on once all are false.
  const [hovered, setHovered] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [inView, setInView] = useState(true);
  /** Set the first time the visitor picks a slide themselves; only Play starts it again. */
  const [stopped, setStopped] = useState(false);
  /** The visitor's Pause / Play choice. Until they make one, it plays unless they prefer less motion or have no mouse. */
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const seen = useRef(new Set<string>());

  const playing = !stopped && (choice ? choice === "play" : motionOk && !touch);
  const autoplay = ready && !phone && count > 1 && playing && !hovered && !keyboard && !hidden && inView;
  const current = slides[Math.min(index, count - 1)];
  const dwell = current ? slideDwellMs(current) : HERO_MIN_DWELL_MS;

  /** Show slide `next` (wrapping round). A visitor's own pick also ends the automatic slideshow. */
  const show = (next: number, byVisitor = true) => {
    setIndex(((next % count) + count) % count);
    if (byVisitor) setStopped(true);
  };
  const advance = useEffectEvent(() => show(index + 1, false));

  // Restarts whenever the slide changes, so every slide gets its full time.
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(advance, dwell);
    return () => window.clearTimeout(timer);
  }, [autoplay, index, dwell]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.4), { threshold: [0, 0.4, 1] });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  // Phones: the counter follows whichever card of the swipe row is mostly in view. The browser reports
  // it as cards cross the line, so nothing is measured while a finger is moving.
  useEffect(() => {
    const rail = railRef.current;
    if (!phone || !rail || typeof IntersectionObserver === "undefined") return;
    const cards = Array.from(rail.children);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= CARD_SHOWN) setRailIndex(cards.indexOf(entry.target));
        }
      },
      { root: rail, threshold: [CARD_SHOWN] },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [phone, count]);

  // Counts a slide as seen once it has been on screen for a second (once per page view).
  useEffect(() => {
    if (!inView || hidden || count === 0) return;
    const showing = phone ? [0, ...(count > 1 ? [1 + railIndex] : [])] : [index];
    const timer = window.setTimeout(() => {
      const keys = showing.flatMap((position) => (slides[position] ? [slideStatKey(slides[position])] : [])).filter((key) => !seen.current.has(key));
      keys.forEach((key) => seen.current.add(key));
      sendHeroEvents(keys.map((key) => ({ key, e: "v" as const })));
    }, SEEN_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [phone, index, railIndex, inView, hidden, count, slides]);

  if (count === 0) return null;

  const toggle = () => {
    if (playing) {
      setChoice("pause");
    } else {
      setStopped(false);
      setChoice("play");
    }
  };
  const toggleLabel = playing ? t.pause : t.play;
  const toggleIcon = (size: string) => (playing ? <PauseIcon className={size} /> : <PlayIcon className={`${size} rtl:-scale-x-100`} />);

  /** A click on any link inside a slide counts as a click on that slide. */
  const countClick = (event: MouseEvent) => {
    const key = (event.target as Element).closest("a")?.closest<HTMLElement>("[data-stat]")?.dataset.stat;
    if (key) sendHeroEvents([{ key, e: "c" }]);
  };

  const renderSlide = (slide: HeroSlide, position: number) => (
    <div
      key={slide.key}
      role="group"
      aria-roledescription="slide"
      aria-label={`${t.slideOf.replace("{n}", String(position + 1)).replace("{total}", String(count))}: ${slideName(slide)}`}
      data-active={position === index}
      data-stat={slideStatKey(slide)}
      className={`hero-slide ${heroSlideLayout(Boolean(slide.image), position > 0)} relative overflow-hidden rounded-lg sm:absolute sm:inset-0 sm:rounded-none ${position > 0 ? "max-sm:min-h-28" : ""}`}
      style={slideSurface(slide, position, rtl)}
    >
      {slide.kind === "campaign" ? (
        <CampaignSlideBody banner={slide} ctaFallback={t.shopNow} labels={countdownLabels} preload={position === 0} compact={position > 0} />
      ) : (
        <ProductSlideBody slide={slide} preload={position === 0} compact={position > 0} />
      )}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="min-w-0"
      aria-roledescription="carousel"
      aria-label={t.carousel}
      style={{ ["--hero-interval" as string]: `${dwell}ms` }}
      onClickCapture={countClick}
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
          aria-live={autoplay ? "off" : "polite"}
          className="flex flex-col gap-3 sm:relative sm:isolate sm:block sm:h-[340px] sm:overflow-hidden sm:rounded-lg lg:h-[380px]"
        >
          {renderSlide(slides[0], 0)}

          {count > 1 && (
            // Phones: a label with a counter, and the swipe row under it. From the small-tablet width up the
            // wrapper and the row dissolve into the stage (see .hero-rail), so the slides take turns there.
            <div className="flex flex-col gap-2 sm:contents">
              <div className="flex items-baseline justify-between gap-3 px-0.5 sm:hidden">
                <p className="text-sm font-extrabold text-ink">{t.moreLabel}</p>
                {count > 2 && (
                  <p className="text-xs font-semibold tabular-nums text-muted" dir="ltr" aria-hidden="true">
                    {Math.min(railIndex, count - 2) + 1} / {count - 1}
                  </p>
                )}
              </div>
              <div ref={railRef} className="hero-rail">
                {slides.slice(1).map((slide, offset) => renderSlide(slide, offset + 1))}
              </div>
            </div>
          )}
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
        // Larger screens: a labelled thumbnail per slide, then Pause / Play.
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
                    {active && <span key={`${index}-${autoplay}`} className={`absolute inset-0 bg-brand ${autoplay ? "hero-progress" : ""}`} />}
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
      )}
    </div>
  );
}
