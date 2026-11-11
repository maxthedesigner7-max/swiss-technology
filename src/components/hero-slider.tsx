"use client";

import Image from "@/components/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AddToCartButton } from "@/components/add-to-cart";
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
  storage: string | null;
  battery: string | null;
  image: string;
  stock: number;
};

const INTERVAL_MS = 6000;

/**
 * The home page hero: featured products, one per slide. Advances on its own
 * every few seconds (not for visitors who prefer reduced motion), pauses
 * while hovered, focused or hidden, and can be swiped on phones.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const copy = useCopy();
  const t = copy.hero;
  const categoryLabel = useCategoryLabel();
  const conditions = copy.conditions as Record<string, string>;
  const rtl = copy.dir === "rtl";
  const count = slides.length;

  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    const visibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      query.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const paused = count < 2 || hovered || focused || stopped || reducedMotion || hidden;

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [paused, index, go]);

  if (count === 0) return null;

  const prevNext = (direction: 1 | -1) => go(index + direction);

  return (
    <section
      className={`relative touch-pan-y ${paused ? "hero-paused" : ""}`}
      aria-roledescription="carousel"
      aria-label={t.carousel}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") prevNext(rtl ? -1 : 1);
        if (event.key === "ArrowLeft") prevNext(rtl ? 1 : -1);
      }}
      // Dragging the photo or a link would start a browser drag and swallow the swipe.
      onDragStart={(event) => event.preventDefault()}
      onPointerCancel={() => {
        swipeStart.current = null;
      }}
      onPointerDown={(event) => {
        swipeStart.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const start = swipeStart.current;
        swipeStart.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
        // Swiping towards the reading start shows the next product.
        prevNext((dx < 0) !== rtl ? 1 : -1);
      }}
      style={{ ["--hero-interval" as string]: `${INTERVAL_MS}ms` }}
    >
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] shadow-2xl backdrop-blur-sm">
        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${(rtl ? 1 : -1) * index * 100}%)` }}
        >
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index;
            const saving = slide.oldPrice && slide.oldPrice > slide.price ? slide.oldPrice - slide.price : 0;
            const href = `${copy.base}/products/${slide.slug}`;
            const specs = [slide.storage, slide.battery ? t.battery.replace("{value}", slide.battery) : null].filter(
              (value): value is string => Boolean(value),
            );
            return (
              <div
                key={slide.slug}
                role="group"
                aria-roledescription="slide"
                aria-label={t.slideOf.replace("{n}", String(slideIndex + 1)).replace("{total}", String(count))}
                aria-hidden={!active}
                inert={!active}
                className="grid w-full shrink-0 grid-cols-1 items-center gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:p-10"
              >
                {/* Photo first on phones, on the far side on wide screens. */}
                <Link
                  href={href}
                  tabIndex={-1}
                  className="relative order-first block aspect-[4/3] overflow-hidden rounded-2xl bg-black/30 lg:order-last"
                >
                  <Image
                    src={slide.image}
                    alt={slide.name}
                    fill
                    priority={slideIndex === 0}
                    sizes="(max-width: 1024px) 92vw, 560px"
                    className={`object-cover transition-transform duration-[6000ms] ease-out ${active ? "scale-105" : "scale-100"}`}
                  />
                  <span className="badge absolute start-3 top-3 bg-white text-ink">
                    {conditions[slide.condition] ?? slide.condition}
                  </span>
                  {saving > 0 && (
                    <span className="badge absolute end-3 top-3 bg-brand text-white">
                      {t.save.replace("{amount}", formatAED(saving))}
                    </span>
                  )}
                </Link>

                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55 rtl:tracking-normal">
                    <span className="text-[#ff7a6e]">{t.featured}</span> · {slide.brand} · {categoryLabel(slide.category)}
                  </p>
                  <h2 className="mt-3 text-3xl font-bold leading-[1.08] tracking-tight text-white [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl">
                    <Link href={href} tabIndex={active ? 0 : -1} className="hover:text-white/90">
                      {slide.name}
                    </Link>
                  </h2>
                  {specs.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {specs.map((spec) => (
                        <li
                          key={spec}
                          className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-medium text-white/80"
                        >
                          {spec}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-3xl font-bold text-white sm:text-4xl">{formatAED(slide.price)}</span>
                    {saving > 0 && slide.oldPrice && (
                      <span className="text-base text-white/45 line-through">{formatAED(slide.oldPrice)}</span>
                    )}
                  </p>
                  <div className="mt-6 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap">
                    <Link href={href} tabIndex={active ? 0 : -1} className="group btn bg-white text-ink hover:bg-white/90">
                      {t.viewDetails}
                      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                    </Link>
                    <AddToCartButton slug={slide.slug} stock={slide.stock} variant="detail" className="sm:w-auto" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5" role="tablist" aria-label={t.carousel}>
            {slides.map((slide, slideIndex) => {
              const active = slideIndex === index;
              return (
                <button
                  key={slide.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={t.goTo.replace("{n}", String(slideIndex + 1))}
                  onClick={() => go(slideIndex)}
                  className={`relative h-2 overflow-hidden rounded-full transition-all duration-300 ${
                    active ? "w-10 bg-white/25" : "w-2 bg-white/30 hover:bg-white/60"
                  }`}
                >
                  {active && <span key={index} className="hero-progress absolute inset-0 rounded-full bg-white" />}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <span className="me-1 text-xs tabular-nums text-white/50" aria-live="polite">
              {t.slideOf.replace("{n}", String(index + 1)).replace("{total}", String(count))}
            </span>
            <button
              type="button"
              onClick={() => setStopped((value) => !value)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 transition hover:bg-white/15 hover:text-white"
              aria-label={stopped ? t.play : t.pause}
              title={stopped ? t.play : t.pause}
            >
              {stopped ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 rtl:-scale-x-100" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
              )}
            </button>
            <button
              type="button"
              onClick={() => prevNext(-1)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:bg-white/15"
              aria-label={t.previous}
            >
              <ChevronRightIcon className="h-4 w-4 -scale-x-100 rtl:scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => prevNext(1)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white transition hover:bg-white/15"
              aria-label={t.next}
            >
              <ChevronRightIcon className="h-4 w-4 rtl:-scale-x-100" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
