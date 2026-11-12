"use client";

import Image from "@/components/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCategoryLabel } from "@/components/categories-provider";
import { ArrowRightIcon, ChevronRightIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";

export type HeroSlide = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  price: number;
  oldPrice: number | null;
  image: string;
};

const INTERVAL_MS = 6000;

/** Soft backgrounds the slides cycle through, like a retailer's campaign banners. */
const TINTS = ["#fdeceb", "#eef2f7", "#f7f0e4", "#e9f4ee", "#f0ecf8", "#e8f2fa"];

/**
 * The home page's banner slider, in the big-retailer format: a contained
 * banner per product (photo on one side, name, price and Shop now on a soft
 * tint), round arrows on the sides and line indicators underneath that fill
 * while a slide shows. Cross-fades every few seconds; pauses
 * while hovered or touched and when the tab is hidden, stops for good once
 * the visitor navigates it themselves, and never moves for reduced-motion
 * visitors. Swipe, arrows, dots and keyboard all work, mirrored for Arabic.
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
  const [userTookOver, setUserTookOver] = useState(false);
  const [motionOk, setMotionOk] = useState(false);
  const [hidden, setHidden] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);
  const navigate = (next: number) => {
    setUserTookOver(true);
    go(next);
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionOk(!reduce.matches);
    update();
    reduce.addEventListener("change", update);
    const visibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      reduce.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const autoplay = count > 1 && motionOk && !held && !userTookOver && !hidden;

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, index, go]);

  if (count === 0) return null;

  return (
    <section className="container-page pt-3 sm:pt-4" aria-roledescription="carousel" aria-label={t.carousel}>
      <div
        className="relative touch-pan-y"
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") navigate(index + (rtl ? -1 : 1));
          if (event.key === "ArrowLeft") navigate(index + (rtl ? 1 : -1));
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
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
          if (!start) return;
          const dx = event.clientX - start.x;
          if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
          navigate(index + ((dx < 0) !== rtl ? 1 : -1));
        }}
        style={{ ["--hero-interval" as string]: `${INTERVAL_MS}ms` }}
      >
        <div className="relative isolate h-[460px] overflow-hidden rounded-lg sm:h-[320px] lg:h-[340px]">
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index;
            const href = `${copy.base}/products/${slide.slug}`;
            const saving = slide.oldPrice && slide.oldPrice > slide.price ? slide.oldPrice - slide.price : 0;
            return (
              <div
                key={slide.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={t.slideOf.replace("{n}", String(slideIndex + 1)).replace("{total}", String(count))}
                aria-hidden={!active}
                inert={!active}
                className={`absolute inset-0 grid grid-rows-[200px_1fr] transition-opacity duration-700 ease-out sm:grid-cols-[1fr_1.15fr] sm:grid-rows-1 ${
                  active ? "z-10 opacity-100" : "z-0 opacity-0"
                }`}
                style={{
                  backgroundColor: TINTS[slideIndex % TINTS.length],
                  backgroundImage: `radial-gradient(120% 90% at ${rtl ? "100%" : "0%"} 0%, rgb(255 255 255 / 0.85) 0%, transparent 55%), radial-gradient(80% 70% at ${rtl ? "0%" : "100%"} 100%, rgb(225 12 12 / 0.07) 0%, transparent 60%)`,
                }}
              >
                <div className="relative order-first overflow-hidden sm:order-last">
                  <Image
                    src={slide.image}
                    alt={slide.name}
                    fill
                    priority={slideIndex === 0}
                    sizes="(max-width: 640px) 100vw, 55vw"
                    className={`object-cover ${active && motionOk ? "ken-burns" : ""}`}
                  />
                </div>

                <div className="flex flex-col justify-center px-6 py-5 sm:px-16 lg:px-20">
                  {active && (
                    <>
                      <p className="animate-rise text-xs font-bold uppercase tracking-[0.16em] text-brand rtl:tracking-normal">
                        {slide.brand} · {categoryLabel(slide.category)} · {conditions[slide.condition] ?? slide.condition}
                      </p>
                      <h2
                        className="animate-rise mt-2 line-clamp-2 text-2xl font-extrabold leading-tight text-ink [--delay:80ms] [overflow-wrap:anywhere] sm:text-3xl lg:text-[40px]"
                        dir="auto"
                      >
                        {slide.name}
                      </h2>
                      <p className="animate-rise mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 [--delay:160ms]">
                        <span className="text-xl font-extrabold text-ink sm:text-2xl">{formatAED(slide.price)}</span>
                        {saving > 0 && slide.oldPrice && (
                          <>
                            <span className="text-sm text-muted line-through">{formatAED(slide.oldPrice)}</span>
                            <span className="rounded-sm bg-brand px-2 py-0.5 text-xs font-bold text-white">
                              {t.save.replace("{amount}", formatAED(saving))}
                            </span>
                          </>
                        )}
                      </p>
                      <div className="animate-rise mt-5 flex flex-wrap items-center gap-4 [--delay:240ms]">
                        <Link href={href} className="btn-cta">
                          {t.shopNow}
                        </Link>
                        <Link href={`${copy.base}/shop`} className="group inline-flex items-center gap-1 text-sm font-bold text-ink hover:text-brand">
                          {t.shopAll}
                          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                        </Link>
                      </div>
                    </>
                  )}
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
              className="absolute start-3 top-[100px] z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-md transition hover:scale-105 sm:start-5 sm:top-1/2"
              aria-label={t.previous}
            >
              <ChevronRightIcon className="h-5 w-5 -scale-x-100 rtl:scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => navigate(index + 1)}
              className="absolute end-3 top-[100px] z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-md transition hover:scale-105 sm:end-5 sm:top-1/2"
              aria-label={t.next}
            >
              <ChevronRightIcon className="h-5 w-5 rtl:-scale-x-100" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex items-center justify-center gap-3 py-4" role="tablist" aria-label={t.carousel}>
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index;
            return (
              <button
                key={slide.slug}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={t.goTo.replace("{n}", String(slideIndex + 1))}
                onClick={() => navigate(slideIndex)}
                className="group grid h-6 w-10 place-items-center"
              >
                <span className="relative block h-[3px] w-full overflow-hidden bg-zinc-200 group-hover:bg-zinc-300">
                  {active && (
                    <span
                      key={`${index}-${autoplay}`}
                      className={`absolute inset-0 bg-brand ${autoplay ? "hero-progress" : ""}`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
