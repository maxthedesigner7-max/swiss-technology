"use client";

import Image from "@/components/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCategoryLabel } from "@/components/categories-provider";
import { ArrowRightIcon, ChevronRightIcon, FlameIcon, PauseIcon, PlayIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";
import { CONDITION_STYLES } from "@/lib/site";

export type HeroSlide = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  image: string;
};

const INTERVAL_MS = 6500;
/** At or below this many units a slide says "Only n left". */
const LOW_STOCK = 3;

/** Soft backgrounds the slides cycle through, like a retailer's campaign banners. */
const TINTS = ["#fdeceb", "#eef2f7", "#f7f0e4", "#e9f4ee", "#f0ecf8", "#e8f2fa"];

/**
 * The home page's banner slider.
 *
 * From the small-tablet width up it is one banner at a time (photo on one
 * side, grade, price and Shop now on a soft tint) that cross-fades every few
 * seconds, with a labelled thumbnail per slide underneath and a Pause button.
 * It pauses while hovered, focused or touched and when the tab is hidden,
 * stops for good once the visitor navigates it themselves, and never moves
 * for reduced-motion visitors.
 *
 * On phones it becomes a row of swipeable cards with the next one peeking in
 * and never moves on its own (rotating banners on mobile send people on
 * detours they didn't choose). Mirrored for Arabic throughout.
 */
export function HeroBanner({ slides }: { slides: HeroSlide[] }) {
  const copy = useCopy();
  const t = copy.hero;
  const categoryLabel = useCategoryLabel();
  const conditions = copy.conditions as Record<string, string>;
  const rtl = copy.dir === "rtl";
  const count = slides.length;

  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [motionOk, setMotionOk] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [phone, setPhone] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const scrollFrame = useRef(0);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  /** Visitor-driven moves: stop the slideshow, and on phones scroll the card into view. */
  const navigate = (next: number) => {
    setStopped(true);
    const target = ((next % count) + count) % count;
    if (phone) {
      const card = trackRef.current?.children[target] as HTMLElement | undefined;
      card?.scrollIntoView({ behavior: motionOk ? "smooth" : "auto", block: "nearest", inline: "start" });
    }
    go(target);
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 639.98px)");
    const update = () => {
      setMotionOk(!reduce.matches);
      setPhone(small.matches);
    };
    update();
    reduce.addEventListener("change", update);
    small.addEventListener("change", update);
    const visibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      reduce.removeEventListener("change", update);
      small.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
      cancelAnimationFrame(scrollFrame.current);
    };
  }, []);

  const canPlay = count > 1 && motionOk && !phone;
  const autoplay = canPlay && !stopped && !held && !hidden;

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, index, go]);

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

  return (
    <div className="min-w-0" aria-roledescription="carousel" aria-label={t.carousel}>
      <div
        className="relative sm:touch-pan-y"
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
        }}
        onKeyDown={(event) => {
          if (phone) return;
          if (event.key === "ArrowRight") navigate(index + (rtl ? -1 : 1));
          if (event.key === "ArrowLeft") navigate(index + (rtl ? 1 : -1));
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (phone) return;
          swipeStart.current = { x: event.clientX, y: event.clientY };
          if (event.pointerType !== "mouse") setHeld(true);
        }}
        onPointerCancel={() => {
          swipeStart.current = null;
          setHeld(false);
        }}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse") setHeld(false);
          const start = swipeStart.current;
          swipeStart.current = null;
          if (!start || phone) return;
          const dx = event.clientX - start.x;
          if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
          navigate(index + ((dx < 0) !== rtl ? 1 : -1));
        }}
        style={{ ["--hero-interval" as string]: `${INTERVAL_MS}ms` }}
      >
        <div ref={trackRef} onScroll={onTrackScroll} className="hero-track sm:relative sm:isolate sm:h-[340px] sm:overflow-hidden sm:rounded-lg lg:h-[380px]">
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index;
            const live = phone || active;
            const href = `${copy.base}/products/${slide.slug}`;
            const saving = slide.oldPrice && slide.oldPrice > slide.price ? slide.oldPrice - slide.price : 0;
            // Desktop replays the text entrance each time a slide comes round.
            const rise = active && motionOk && !phone ? "animate-rise" : "";
            return (
              <div
                key={slide.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={`${t.slideOf.replace("{n}", String(slideIndex + 1)).replace("{total}", String(count))}: ${slide.name}`}
                aria-hidden={!live}
                inert={!live}
                className={`flex flex-col overflow-hidden rounded-lg sm:absolute sm:inset-0 sm:grid sm:grid-cols-[1fr_1.1fr] sm:rounded-none sm:transition-opacity sm:duration-700 sm:ease-out ${
                  active ? "sm:z-10 sm:opacity-100" : "sm:z-0 sm:opacity-0"
                }`}
                style={{
                  backgroundColor: TINTS[slideIndex % TINTS.length],
                  backgroundImage: `radial-gradient(120% 90% at ${rtl ? "100%" : "0%"} 0%, rgb(255 255 255 / 0.85) 0%, transparent 55%), radial-gradient(80% 70% at ${rtl ? "0%" : "100%"} 100%, rgb(225 12 12 / 0.07) 0%, transparent 60%)`,
                }}
              >
                <div className="relative h-[170px] shrink-0 overflow-hidden sm:order-last sm:h-auto">
                  <Image
                    src={slide.image}
                    alt={slide.name}
                    fill
                    priority={slideIndex === 0}
                    sizes="(max-width: 640px) 86vw, (max-width: 1024px) 55vw, 520px"
                    className={`object-cover ${active && motionOk && !phone ? "ken-burns" : ""}`}
                  />
                </div>

                <div key={active ? `on-${index}` : "off"} className="flex flex-1 flex-col justify-center px-4 py-4 sm:px-12 sm:py-6 lg:px-14">
                  <p className={`${rise} truncate text-[11px] font-bold uppercase tracking-[0.16em] text-brand rtl:tracking-normal sm:text-xs`}>
                    {slide.brand} · {categoryLabel(slide.category)}
                  </p>
                  <h2
                    className={`${rise} mt-1.5 line-clamp-2 text-xl font-extrabold leading-tight text-ink [--delay:70ms] [overflow-wrap:anywhere] rtl:text-right sm:mt-2 sm:text-3xl lg:text-[38px]`}
                    dir="auto"
                  >
                    {slide.name}
                  </h2>
                  <p className={`${rise} mt-2.5 flex flex-wrap items-center gap-1.5 [--delay:140ms] sm:mt-3`}>
                    <span
                      className={`rounded-sm px-1.5 py-0.5 text-[11px] font-extrabold uppercase rtl:tracking-normal ${
                        CONDITION_STYLES[slide.condition]?.replace(/ring-1 ring-\S+/g, "") ?? "bg-white text-ink"
                      }`}
                    >
                      {conditions[slide.condition] ?? slide.condition}
                    </span>
                    {slide.stock <= LOW_STOCK && (
                      <span className="inline-flex items-center gap-1 rounded-sm bg-white/80 px-1.5 py-0.5 text-[11px] font-bold text-brand">
                        <FlameIcon className="h-3 w-3" />
                        {t.onlyLeft.replace("{n}", String(slide.stock))}
                      </span>
                    )}
                  </p>
                  <p className={`${rise} mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 [--delay:210ms] sm:mt-3`}>
                    <span className="text-lg font-extrabold text-ink sm:text-2xl">{formatAED(slide.price)}</span>
                    {saving > 0 && slide.oldPrice && (
                      <>
                        <span className="text-sm text-muted line-through">{formatAED(slide.oldPrice)}</span>
                        <span className="rounded-sm bg-brand px-2 py-0.5 text-xs font-bold text-white">
                          {t.save.replace("{amount}", formatAED(saving))}
                        </span>
                      </>
                    )}
                  </p>
                  <div className={`${rise} mt-4 flex flex-wrap items-center gap-4 [--delay:280ms] sm:mt-5`}>
                    <Link prefetch={false} href={href} className="btn-cta max-sm:min-h-10 max-sm:px-4 max-sm:text-xs">
                      {t.shopNow}
                    </Link>
                    <Link
                      prefetch={false}
                      href={`${copy.base}/shop`}
                      className="group hidden items-center gap-1 text-sm font-bold text-ink hover:text-brand sm:inline-flex"
                    >
                      {t.shopAll}
                      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => navigate(index - 1)}
              className="absolute start-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-md transition hover:scale-105 sm:grid"
              aria-label={t.previous}
            >
              <ChevronRightIcon className="h-5 w-5 -scale-x-100 rtl:scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => navigate(index + 1)}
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
          {/* Phones: dots under the swipeable cards. */}
          <div className="flex items-center justify-center gap-0.5 pt-2.5 sm:hidden">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.slug}
                type="button"
                aria-label={`${t.goTo.replace("{n}", String(slideIndex + 1))}: ${slide.name}`}
                aria-current={slideIndex === index ? "true" : undefined}
                onClick={() => navigate(slideIndex)}
                className="grid h-6 w-6 place-items-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                    slideIndex === index ? "w-5 bg-brand" : "w-1.5 bg-zinc-300"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Larger screens: a labelled thumbnail per slide, then Pause / Play. */}
          <div className="mt-3 hidden items-stretch gap-2 sm:flex">
            <div className="grid min-w-0 flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
              {slides.map((slide, slideIndex) => {
                const active = slideIndex === index;
                return (
                  <button
                    key={slide.slug}
                    type="button"
                    aria-label={`${t.goTo.replace("{n}", String(slideIndex + 1))}: ${slide.name}`}
                    aria-current={active ? "true" : undefined}
                    onClick={() => navigate(slideIndex)}
                    className={`group relative flex min-w-0 items-center gap-2.5 overflow-hidden rounded-md border bg-white p-1.5 text-start transition-[border-color,box-shadow] duration-200 ${
                      active ? "border-ink shadow-sm" : "border-rule hover:border-zinc-400"
                    }`}
                  >
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-surface max-md:mx-auto">
                      <Image src={slide.image} alt="" fill sizes="40px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                    </span>
                    <span className="hidden min-w-0 md:block">
                      <span className={`block truncate text-xs font-bold rtl:text-right ${active ? "text-ink" : "text-ink-soft"}`} dir="auto">
                        {slide.name}
                      </span>
                      <span className="block text-xs text-muted">{formatAED(slide.price)}</span>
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
            {canPlay && (
              <button
                type="button"
                onClick={() => setStopped((value) => !value)}
                aria-label={stopped ? t.play : t.pause}
                title={stopped ? t.play : t.pause}
                className="grid w-11 shrink-0 place-items-center rounded-md border border-rule bg-white text-ink transition-colors hover:border-ink"
              >
                {stopped ? <PlayIcon className="h-4 w-4 rtl:-scale-x-100" /> : <PauseIcon className="h-4 w-4" />}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
