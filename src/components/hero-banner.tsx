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

/**
 * Full-width banner slider: one large product photo per slide with the name,
 * price and a Shop now button over it. Cross-fades every few seconds; pauses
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
    <section
      className="relative isolate h-[min(78vh,600px)] min-h-[440px] touch-pan-y overflow-hidden bg-black sm:h-[min(80vh,620px)]"
      aria-roledescription="carousel"
      aria-label={t.carousel}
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
            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${active ? "z-10 opacity-100" : "z-0 opacity-0"}`}
          >
            <Image
              src={slide.image}
              alt={slide.name}
              fill
              priority={slideIndex === 0}
              sizes="100vw"
              className={`object-cover ${active && motionOk ? "ken-burns" : ""}`}
            />
            {/* Shade behind the text: from the bottom on phones, from the reading side on wide screens. */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10 lg:hidden" aria-hidden="true" />
            <div
              className="absolute inset-0 hidden bg-gradient-to-r from-black/80 via-black/40 to-transparent lg:block rtl:bg-gradient-to-l"
              aria-hidden="true"
            />

            <div className="container-page relative flex h-full items-end pb-20 lg:items-center lg:pb-0">
              {active && (
                <div className="max-w-xl text-white">
                  <p className="animate-rise text-[11px] font-bold uppercase tracking-[0.2em] text-white/70 rtl:tracking-normal">
                    {slide.brand} · {categoryLabel(slide.category)} · {conditions[slide.condition] ?? slide.condition}
                  </p>
                  <h2
                    className="animate-rise mt-3 text-4xl font-bold leading-[1.05] tracking-tight [--delay:80ms] [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl"
                    dir="auto"
                  >
                    {slide.name}
                  </h2>
                  <p className="animate-rise mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 [--delay:160ms]">
                    <span className="text-2xl font-bold sm:text-3xl">{formatAED(slide.price)}</span>
                    {saving > 0 && slide.oldPrice && (
                      <>
                        <span className="text-base text-white/55 line-through">{formatAED(slide.oldPrice)}</span>
                        <span className="badge bg-brand text-white">{t.save.replace("{amount}", formatAED(saving))}</span>
                      </>
                    )}
                  </p>
                  <div className="animate-rise mt-7 flex flex-wrap gap-3 [--delay:240ms]">
                    <Link href={href} className="group btn bg-white text-ink hover:bg-white/90">
                      {t.shopNow}
                      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                    </Link>
                    <Link
                      href={`${copy.base}/shop`}
                      className="btn border border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20"
                    >
                      {t.shopAll}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-0 z-20">
          <div className="container-page flex items-center justify-between gap-4 pb-6">
            <div className="flex items-center gap-2" role="tablist" aria-label={t.carousel}>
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
                    className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 ${
                      active ? "w-10 bg-white/30" : "w-4 bg-white/40 hover:bg-white/70"
                    }`}
                  >
                    {active && (
                      <span
                        key={`${index}-${autoplay}`}
                        className={`absolute inset-0 rounded-full bg-white ${autoplay ? "hero-progress" : ""}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(index - 1)}
                className="grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-white hover:text-ink"
                aria-label={t.previous}
              >
                <ChevronRightIcon className="h-4 w-4 -scale-x-100 rtl:scale-x-100" />
              </button>
              <button
                type="button"
                onClick={() => navigate(index + 1)}
                className="grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-white hover:text-ink"
                aria-label={t.next}
              >
                <ChevronRightIcon className="h-4 w-4 rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
