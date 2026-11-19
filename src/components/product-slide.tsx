"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useCategoryLabel } from "@/components/categories-provider";
import { heroPhotoBox, heroPhotoSizes } from "@/components/campaign-slide";
import { HeroPhoto } from "@/components/hero-photo";
import { ArrowRightIcon, BatteryIcon, FlameIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";
import type { ProductSlide } from "@/lib/hero-slides";
import { CONDITION_STYLES } from "@/lib/site";

/** At or below this many units a slide says "Only n left". */
const LOW_STOCK = 3;

/**
 * A device's slide: photo, grade, price and Shop now. `compact` is a swipe-row
 * card on phones: a shorter text block with the whole card as the link, and no
 * button. From the small-tablet width up it is identical to the lead slide.
 */
export function ProductSlideBody({ slide, preload, compact = false }: { slide: ProductSlide; preload: boolean; compact?: boolean }) {
  const copy = useCopy();
  const t = copy.hero;
  const categoryLabel = useCategoryLabel();
  const conditions = copy.conditions as Record<string, string>;
  const href = `${copy.base}/products/${slide.slug}`;
  const saving = slide.oldPrice && slide.oldPrice > slide.price ? slide.oldPrice - slide.price : 0;
  const saveLabel = t.save.replace("{amount}", formatAED(saving));
  const eyebrow = slide.pick ? `${t.pickOfDay} · ${slide.brand}` : `${slide.brand} · ${categoryLabel(slide.category)}`;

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
      <HeroPhoto
        src={slide.image}
        alt={slide.name}
        sizes={heroPhotoSizes(compact)}
        ratio={slide.imageRatio}
        preload={preload}
        card={compact}
        className={heroPhotoBox(compact)}
      >
        {!compact && (
          <>
            <span className="absolute inset-x-2.5 bottom-2.5 flex flex-wrap gap-1.5 sm:hidden [&>*]:shadow-sm">{chips}</span>
            {saving > 0 && (
              <span className="absolute end-2.5 top-2.5 rounded-sm bg-brand px-2 py-0.5 text-[11px] font-bold text-white shadow-sm sm:hidden">
                {saveLabel}
              </span>
            )}
          </>
        )}
      </HeroPhoto>

      <div className={`flex min-w-0 flex-1 flex-col justify-center ${compact ? "px-3 py-2.5" : "px-4 pb-4 pt-3"} sm:px-16 sm:py-6`}>
        <p className="truncate text-[11px] font-bold uppercase tracking-[0.16em] text-brand rtl:tracking-normal sm:text-xs">{eyebrow}</p>
        <h2
          className={`mt-1 line-clamp-2 font-extrabold leading-snug text-ink [overflow-wrap:anywhere] rtl:text-right sm:mt-2 sm:text-3xl sm:leading-tight lg:text-[38px] ${
            compact ? "text-sm" : "text-[17px]"
          }`}
          dir="auto"
        >
          {slide.name}
        </h2>
        <p className="mt-3 hidden flex-wrap items-center gap-1.5 sm:flex">{chips}</p>
        {/* Phones: price and Shop now share one row (a card in the swipe row has no button, but shows the grade). */}
        <div className={`${compact ? "mt-1" : "mt-2.5"} flex items-center justify-between gap-2 sm:mt-3 sm:block`}>
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 sm:gap-x-2.5">
            <span className={`whitespace-nowrap font-extrabold text-ink sm:text-2xl ${compact ? "text-base" : "text-lg"}`}>{formatAED(slide.price)}</span>
            {saving > 0 && slide.oldPrice && (
              <>
                <span className="whitespace-nowrap text-xs text-muted line-through sm:text-sm">{formatAED(slide.oldPrice)}</span>
                <span className="rounded-sm bg-brand px-2 py-0.5 text-xs font-bold text-white max-sm:hidden">{saveLabel}</span>
              </>
            )}
          </p>
          {!compact && (
            <Link prefetch={false} href={href} className="btn-cta min-h-10 shrink-0 px-3.5 text-xs tracking-[0.1em] sm:hidden">
              {t.shopNow}
            </Link>
          )}
        </div>
        {compact && (
          <p className="mt-1 flex flex-wrap gap-1.5 sm:hidden">
            <span
              className={`rounded-sm px-1.5 py-0.5 text-[11px] font-extrabold uppercase rtl:tracking-normal ${
                CONDITION_STYLES[slide.condition]?.replace(/ring-1 ring-\S+/g, "") ?? "bg-surface text-ink"
              }`}
            >
              {conditions[slide.condition] ?? slide.condition}
            </span>
          </p>
        )}
        <div className="mt-5 hidden flex-wrap items-center gap-4 sm:flex">
          <Link prefetch={false} href={href} className="btn-cta">
            {t.shopNow}
          </Link>
          <Link prefetch={false} href={`${copy.base}/shop`} className="group inline-flex items-center gap-1 text-sm font-bold text-ink hover:text-brand">
            {t.shopAll}
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
          </Link>
        </div>
      </div>
      {compact && (
        // The whole card is the link on phones; the buttons above take over from the small-tablet width up.
        <Link prefetch={false} href={href} aria-label={slide.name} className="absolute inset-0 z-10 sm:hidden" />
      )}
    </>
  );
}
