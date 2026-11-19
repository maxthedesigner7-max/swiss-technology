"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { CampaignSlideBody, campaignSurface, heroSlideLayout } from "@/components/campaign-slide";
import { ChevronRightIcon, PauseIcon, PlayIcon, SparkleIcon } from "@/components/icons";
import Image from "@/components/image";
import { ProductSlideBody } from "@/components/product-slide";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";
import { HERO_SLIDE_MS, type HeroSlide, slideStatKey } from "@/lib/hero-slides";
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

/** How much of a card must show before it counts as the current one on a phone. */
const CARD_SHOWN = 0.6;
/** A slide counts as seen once it has been on screen this long. */
const SEEN_AFTER_MS = 1000;

/**
 * The home page's banner, on every screen size.
 *
 * It moves on by itself every 3 seconds (HERO_SLIDE_MS) and holds still while
 * someone is using it: the mouse over it, a finger on it, keyboard focus inside
 * it, the tab in the background or the banner scrolled out of view. The first
 * time a visitor picks a slide themselves (an arrow, a dot or thumbnail, a swipe
 * or the keyboard) it stops moving on its own for good, until they press Play.
 * Visitors who asked their device for less motion start paused.
 *
 * Phones: one row of swipeable cards (photo on top, text below), the next card
 * peeking in, with a dot per slide (the current one fills while it shows) and
 * Pause / Play under it. The row slides sideways only, never the page.
 *
 * From the small-tablet width up it is one slide at a time (text on a soft
 * tint, photo beside it), arrows and a labelled thumbnail per slide, and Pause /
 * Play. Slides take turns: the old one fades out, then the new one fades in, so
 * two lines of text are never on screen together.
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
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, serverFalse);
  /** Nothing moves before the page is interactive. */
  const ready = useSyncExternalStore(subscribeNever, () => true, serverFalse);

  /** The slide showing (on a phone: the card at the start of the row). */
  const [index, setIndex] = useState(0);
  /** Counts each automatic move, so the next wait starts even when the slide shown didn't change. */
  const [tick, setTick] = useState(0);
  // Each of these holds the slideshow while true; it carries on once all are false.
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [inView, setInView] = useState(true);
  /** Set the first time the visitor picks a slide themselves; only Play starts it again. */
  const [stopped, setStopped] = useState(false);
  /** The visitor's Pause / Play choice. Until they make one, it plays unless they prefer less motion. */
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  /** True while a finger is on the banner, so a sideways scroll then is the visitor's own swipe. */
  const fingerDown = useRef(false);
  /** Until this time a scroll of the row is the banner's own move, not the visitor's. */
  const movingUntil = useRef(0);
  const seen = useRef(new Set<string>());

  const playing = !stopped && (choice ? choice === "play" : motionOk);
  const autoplay = ready && count > 1 && playing && !hovered && !touched && !keyboard && !hidden && inView;

  /**
   * Phones: scroll the row (sideways only, never the page) until card
   * `target` sits at its start. False when the row can't move that way, e.g.
   * the last card already shows as far as it can.
   */
  const scrollToCard = (target: number, smooth: boolean): boolean => {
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
    const behavior = smooth && motionOk ? "smooth" : "auto";
    movingUntil.current = Date.now() + (behavior === "smooth" ? 1500 : 300);
    track.scrollTo({ left: to, behavior });
    return true;
  };

  /** Show slide `next` (wrapping round). A visitor's own pick also ends the automatic slideshow. */
  const show = (next: number, byVisitor = true) => {
    const target = ((next % count) + count) % count;
    if (byVisitor) setStopped(true);
    // On a phone the row's observer moves `index` along as the cards slide. Going back to the first card
    // on its own is a quick cut rather than a long rewind past every card.
    const rewinding = !byVisitor && target < index;
    if (phone && scrollToCard(target, !rewinding)) return;
    setIndex(target);
  };

  const advance = useEffectEvent(() => {
    show(index + 1, false);
    setTick((n) => n + 1);
  });

  // Waits the same time after every move (and after any pause), so the pace stays even on a phone, where the
  // slide shown only updates once the row has scrolled.
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(advance, HERO_SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, tick]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.4), { threshold: [0, 0.4, 1] });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  // Phones: the current slide is whichever card of the row is mostly in view. The browser reports it as
  // cards cross the line, so nothing is measured while a finger is moving.
  useEffect(() => {
    const track = trackRef.current;
    if (!phone || !track || typeof IntersectionObserver === "undefined") return;
    const cards = Array.from(track.children);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= CARD_SHOWN) setIndex(cards.indexOf(entry.target));
        }
      },
      { root: track, threshold: [CARD_SHOWN] },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [phone, count]);

  // Counts a slide as seen once it has been on screen for a second (once per page view).
  useEffect(() => {
    if (!inView || hidden || !slides[index]) return;
    const key = slideStatKey(slides[index]);
    const timer = window.setTimeout(() => {
      if (seen.current.has(key)) return;
      seen.current.add(key);
      sendHeroEvents([{ key, e: "v" }]);
    }, SEEN_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [index, inView, hidden, slides]);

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

  /** Phones: a sideways scroll the banner didn't start itself (or one with a finger down) is the visitor's own swipe. */
  const visitorScrolled = () => {
    if (fingerDown.current || Date.now() > movingUntil.current) setStopped(true);
  };

  const renderSlide = (slide: HeroSlide, position: number) => (
    <div
      key={slide.key}
      role="group"
      aria-roledescription="slide"
      aria-label={`${t.slideOf.replace("{n}", String(position + 1)).replace("{total}", String(count))}: ${slideName(slide)}`}
      data-active={position === index}
      data-stat={slideStatKey(slide)}
      className={`hero-slide ${heroSlideLayout(Boolean(slide.image))} relative overflow-hidden rounded-lg sm:absolute sm:inset-0 sm:rounded-none`}
      style={slideSurface(slide, position, rtl)}
    >
      {slide.kind === "campaign" ? (
        <CampaignSlideBody banner={slide} ctaFallback={t.shopNow} labels={countdownLabels} preload={position === 0} />
      ) : (
        <ProductSlideBody slide={slide} preload={position === 0} />
      )}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="min-w-0"
      aria-roledescription="carousel"
      aria-label={t.carousel}
      style={{ ["--hero-interval" as string]: `${HERO_SLIDE_MS}ms` }}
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
        onTouchStart={() => {
          fingerDown.current = true;
          setTouched(true);
        }}
        onTouchEnd={() => {
          fingerDown.current = false;
          setTouched(false);
        }}
        onTouchCancel={() => {
          fingerDown.current = false;
          setTouched(false);
        }}
        onKeyDown={(event) => {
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
          data-single={count === 1 ? "" : undefined}
          onScroll={visitorScrolled}
          onWheel={(event) => {
            if (phone && Math.abs(event.deltaX) > Math.abs(event.deltaY)) setStopped(true);
          }}
          aria-live={autoplay ? "off" : "polite"}
          className="hero-track sm:relative sm:isolate sm:h-[340px] sm:overflow-hidden sm:rounded-lg lg:h-[380px]"
        >
          {slides.map(renderSlide)}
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
          {/* Phones: a dot per slide under the row (the current one fills while it shows), then Pause / Play. */}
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
                    {active && <span key={`${index}-${autoplay}-${tick}`} className={`absolute inset-0 bg-brand ${autoplay ? "hero-progress" : ""}`} />}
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
                        <span key={`${index}-${autoplay}-${tick}`} className={`absolute inset-0 bg-brand ${autoplay ? "hero-progress" : ""}`} />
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
