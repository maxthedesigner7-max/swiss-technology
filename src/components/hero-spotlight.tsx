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

const INTERVAL_MS = 7000;

/**
 * The hero's featured-product spotlight. One product at a time with a strip
 * of the others underneath, so every featured device is visible at a glance.
 * It only advances by itself on large screens with a mouse (never on phones,
 * where auto-rotation causes mis-taps), and stops on hover, focus, a hidden
 * tab, the pause button or a reduced-motion preference.
 */
export function HeroSpotlight({ slides }: { slides: HeroSlide[] }) {
  const copy = useCopy();
  const t = copy.hero;
  const categoryLabel = useCategoryLabel();
  const conditions = copy.conditions as Record<string, string>;
  const rtl = copy.dir === "rtl";
  const count = slides.length;

  const [index, setIndex] = useState(0);
  const [canAuto, setCanAuto] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [hidden, setHidden] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setCanAuto(desktop.matches && !reduce.matches);
      setAllowMotion(!reduce.matches);
    };
    update();
    desktop.addEventListener("change", update);
    reduce.addEventListener("change", update);
    const visibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      desktop.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const autoplay = count > 1 && canAuto && !hovered && !focused && !stopped && !hidden;

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, index, go]);

  // Keep the active thumbnail in view inside the strip (without scrolling the page).
  useEffect(() => {
    const rail = railRef.current;
    const active = rail?.querySelector<HTMLElement>(`[data-thumb="${index}"]`);
    if (!rail || !active) return;
    const left = active.offsetLeft - (rail.clientWidth - active.clientWidth) / 2;
    rail.scrollTo({ left, behavior: allowMotion ? "smooth" : "auto" });
  }, [index, allowMotion]);

  if (count === 0) return null;
  const slide = slides[index];
  const saving = slide.oldPrice && slide.oldPrice > slide.price ? slide.oldPrice - slide.price : 0;
  const href = `${copy.base}/products/${slide.slug}`;
  const specs = [
    conditions[slide.condition] ?? slide.condition,
    slide.storage,
    slide.battery ? t.battery.replace("{value}", slide.battery) : null,
  ].filter((value): value is string => Boolean(value));

  function tilt(event: React.PointerEvent<HTMLDivElement>) {
    const element = tiltRef.current;
    if (!element || !allowMotion || event.pointerType !== "mouse") return;
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    element.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
  }

  function untilt() {
    if (tiltRef.current) tiltRef.current.style.transform = "";
  }

  return (
    <section
      className="flex h-full flex-col"
      aria-roledescription="carousel"
      aria-label={t.carousel}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        untilt();
      }}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(index + (rtl ? -1 : 1));
        if (event.key === "ArrowLeft") go(index + (rtl ? 1 : -1));
      }}
      style={{ ["--hero-interval" as string]: `${INTERVAL_MS}ms` }}
    >
      <div className="grid flex-1 grid-cols-1 items-center gap-5 sm:grid-cols-[1.15fr_1fr] sm:gap-6">
        {/* Photo: cross-fades between products, tilts towards the mouse. */}
        <div
          className="relative touch-pan-y"
          onPointerMove={tilt}
          onPointerLeave={untilt}
          onDragStart={(event) => event.preventDefault()}
          onPointerDown={(event) => {
            swipeStart.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerCancel={() => {
            swipeStart.current = null;
          }}
          onPointerUp={(event) => {
            const start = swipeStart.current;
            swipeStart.current = null;
            if (!start) return;
            const dx = event.clientX - start.x;
            if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
            go(index + ((dx < 0) !== rtl ? 1 : -1));
          }}
        >
          <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand/30 via-orange-500/10 to-transparent blur-2xl" aria-hidden="true" />
          <div
            ref={tiltRef}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black/40 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/10 transition-transform duration-300 ease-out will-change-transform"
          >
            {slides.map((entry, slideIndex) => {
              const active = slideIndex === index;
              return (
                <Link
                  key={entry.slug}
                  href={`${copy.base}/products/${entry.slug}`}
                  tabIndex={-1}
                  aria-hidden={!active}
                  className={`absolute inset-0 transition-opacity duration-700 ease-out ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
                >
                  <Image
                    src={entry.image}
                    alt={active ? entry.name : ""}
                    fill
                    priority={slideIndex === 0}
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 50vw, 420px"
                    className={`object-cover ${active ? "ken-burns" : ""}`}
                  />
                </Link>
              );
            })}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" aria-hidden="true" />
            {saving > 0 && (
              <span className="badge absolute end-3 top-3 bg-brand text-white shadow-lg">
                {t.save.replace("{amount}", formatAED(saving))}
              </span>
            )}
            {count > 1 && (
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => go(index - 1)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/70"
                  aria-label={t.previous}
                >
                  <ChevronRightIcon className="h-4 w-4 -scale-x-100 rtl:scale-x-100" />
                </button>
                <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur" aria-live="polite">
                  {t.slideOf.replace("{n}", String(index + 1)).replace("{total}", String(count))}
                </span>
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/70"
                  aria-label={t.next}
                >
                  <ChevronRightIcon className="h-4 w-4 rtl:-scale-x-100" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Details: re-run their entrance on every product change. */}
        <div key={slide.slug} className="min-w-0" role="group" aria-roledescription="slide" aria-label={slide.name}>
          <p className="animate-rise flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/55 rtl:tracking-normal">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff7a6e]" aria-hidden="true" />
            <span className="text-[#ff9a8f]">{t.spotlight}</span>
            <span className="truncate">
              · {slide.brand} · {categoryLabel(slide.category)}
            </span>
          </p>
          <h2 className="animate-rise mt-3 text-2xl font-bold leading-[1.12] tracking-tight text-white [--delay:60ms] [overflow-wrap:anywhere] sm:text-[1.7rem] xl:text-3xl">
            <Link href={href} className="transition hover:text-white/85" dir="auto">
              {slide.name}
            </Link>
          </h2>
          <ul className="animate-rise mt-3 flex flex-wrap gap-1.5 [--delay:120ms]">
            {specs.map((spec) => (
              <li key={spec} className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white/80">
                {spec}
              </li>
            ))}
          </ul>
          <p className="animate-rise mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 [--delay:180ms]">
            <span className="text-3xl font-bold tracking-tight text-white">{formatAED(slide.price)}</span>
            {saving > 0 && slide.oldPrice && <span className="text-sm text-white/45 line-through">{formatAED(slide.oldPrice)}</span>}
          </p>
          <div className="animate-rise mt-5 grid grid-cols-2 gap-2 [--delay:240ms]">
            <Link href={href} className="group btn bg-white px-3 text-ink hover:bg-white/90">
              {t.viewDetails}
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
            </Link>
            <AddToCartButton slug={slide.slug} stock={slide.stock} variant="detail" className="px-3" />
          </div>
        </div>
      </div>

      {/* Strip of every featured product: tap to show it. */}
      {count > 1 && (
        <div className="mt-5 border-t border-white/10 pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45 rtl:tracking-normal">{t.moreFeatured}</p>
            {canAuto && (
              <button
                type="button"
                onClick={() => setStopped((value) => !value)}
                className="grid h-7 w-7 place-items-center rounded-full border border-white/15 text-white/70 transition hover:bg-white/10 hover:text-white"
                aria-label={stopped ? t.play : t.pause}
                title={stopped ? t.play : t.pause}
              >
                {stopped ? (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 rtl:-scale-x-100" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
                )}
              </button>
            )}
          </div>
          <div ref={railRef} className="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label={t.carousel}>
            {slides.map((entry, slideIndex) => {
              const active = slideIndex === index;
              return (
                <button
                  key={entry.slug}
                  type="button"
                  role="tab"
                  data-thumb={slideIndex}
                  aria-selected={active}
                  aria-label={t.goTo.replace("{n}", String(slideIndex + 1))}
                  onClick={() => go(slideIndex)}
                  className={`relative flex w-48 shrink-0 snap-start items-center gap-2.5 overflow-hidden rounded-xl border p-1.5 text-start transition ${
                    active ? "border-white/40 bg-white/[0.12]" : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]"
                  }`}
                >
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-black/30">
                    <Image src={entry.image} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-white" dir="auto">{entry.name}</span>
                    <span className="block text-[11px] text-white/55">{formatAED(entry.price)}</span>
                  </span>
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10" aria-hidden="true">
                      <span key={`${index}-${autoplay}`} className={`absolute inset-0 bg-[#ff7a6e] ${autoplay ? "hero-progress" : ""}`} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
