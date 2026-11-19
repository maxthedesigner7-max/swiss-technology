"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { HeroPhoto } from "@/components/hero-photo";
import type { BannerTheme, CampaignBanner } from "@/lib/banner-config";

/*
 * One campaign banner (Admin → Banners) as the home slider draws it. Shared
 * by the storefront slider and the admin's live preview, so what the admin
 * sees while typing is exactly what customers get.
 */

export type CountdownLabels = { endsIn: string; days: string; hours: string; mins: string; secs: string };

/**
 * A slide's layout: on phones the photo sits on top of the text; from the
 * small-tablet width up it sits beside the text, on the end side.
 */
export function heroSlideLayout(hasImage: boolean): string {
  return `flex flex-col sm:grid ${hasImage ? "sm:grid-cols-[1fr_1.1fr]" : "sm:grid-cols-1"}`;
}

/** The photo's box within a slide (see `heroSlideLayout`): 16:9 on phones. */
export const HERO_PHOTO_BOX = "aspect-video shrink-0 sm:order-last sm:aspect-auto";

/** How wide the photo is drawn: a phone card (86% of the page), half the banner, or its fixed desktop size. */
export const HERO_PHOTO_SIZES = "(max-width: 639px) calc((100vw - 2rem) * 0.86), (max-width: 1023px) 52vw, 520px";

/** The banner's background and whether its text is light-on-dark. */
export function campaignSurface(theme: BannerTheme, rtl: boolean): { style: CSSProperties; dark: boolean } {
  const near = rtl ? "100%" : "0%";
  const far = rtl ? "0%" : "100%";
  if (theme === "dark") {
    return {
      dark: true,
      style: {
        backgroundColor: "#151515",
        backgroundImage: `radial-gradient(90% 120% at ${far} 100%, rgb(225 12 12 / 0.45) 0%, transparent 60%), radial-gradient(70% 90% at ${near} 0%, rgb(255 255 255 / 0.08) 0%, transparent 60%)`,
      },
    };
  }
  if (theme === "light") {
    return {
      dark: false,
      style: {
        backgroundColor: "#fdeceb",
        backgroundImage: `radial-gradient(120% 90% at ${near} 0%, rgb(255 255 255 / 0.9) 0%, transparent 55%), radial-gradient(80% 70% at ${far} 100%, rgb(225 12 12 / 0.1) 0%, transparent 60%)`,
      },
    };
  }
  return {
    dark: true,
    style: {
      backgroundColor: "var(--color-bar)",
      backgroundImage: `radial-gradient(120% 90% at ${near} 0%, rgb(255 255 255 / 0.22) 0%, transparent 55%), radial-gradient(90% 80% at ${far} 100%, rgb(0 0 0 / 0.3) 0%, transparent 60%)`,
    },
  };
}

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    mins: Math.floor((total % 3600) / 60),
    secs: total % 60,
  };
}

/** "Ends in" boxes that tick every second; drawn only after mount so server and client agree. */
export function Countdown({ to, labels, dark, className = "" }: { to: string; labels: CountdownLabels; dark: boolean; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const end = Date.parse(to);
  if (now !== null && end <= now) return null;
  const left = split(now === null ? 0 : end - now);
  const units = [
    ...(left.days > 0 ? [{ value: left.days, label: labels.days }] : []),
    { value: left.hours, label: labels.hours },
    { value: left.mins, label: labels.mins },
    { value: left.secs, label: labels.secs },
  ];

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${now === null ? "invisible" : ""} ${className}`}>
      <span className={`me-1 text-[11px] font-bold uppercase tracking-[0.12em] rtl:tracking-normal max-sm:w-full ${dark ? "text-white/80" : "text-muted"}`}>
        {labels.endsIn}
      </span>
      {units.map((unit) => (
        <span
          key={unit.label}
          className={`grid min-w-[34px] place-items-center rounded-md px-1 py-1 sm:min-w-[42px] sm:px-1.5 ${dark ? "bg-white/15 text-white ring-1 ring-white/20" : "bg-white text-ink ring-1 ring-rule"}`}
        >
          <span className="text-sm font-extrabold leading-none tabular-nums sm:text-lg">{String(unit.value).padStart(2, "0")}</span>
          <span className={`mt-0.5 text-[11px] font-semibold uppercase leading-none rtl:tracking-normal ${dark ? "text-white/75" : "text-muted"}`}>
            {unit.label}
          </span>
        </span>
      ))}
    </div>
  );
}

/** The banner's link: a plain link inside the shop, a new tab for another site. */
function CampaignLink({ href, className, label, children }: { href: string; className: string; label?: string; children?: ReactNode }) {
  return /^https?:\/\//.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={className}>
      {children}
    </a>
  ) : (
    <Link prefetch={false} href={href} aria-label={label} className={className}>
      {children}
    </Link>
  );
}

/**
 * The photo (when there is one) and the text of a campaign banner. The
 * caller provides the slide box; this fills it.
 */
export function CampaignSlideBody({
  banner,
  ctaFallback,
  labels,
  preload = false,
  preview = false,
}: {
  banner: Omit<CampaignBanner, "id"> & { imageRatio?: number | null };
  ctaFallback: string;
  labels: CountdownLabels;
  /** The first slide's photo: fetched from the page head. */
  preload?: boolean;
  /** Admin preview: the button doesn't navigate. */
  preview?: boolean;
}) {
  const dark = banner.theme !== "light";
  const cta = banner.ctaLabel || ctaFallback;
  const buttonClass = `btn-cta ${dark ? "btn-cta-light" : ""} max-sm:min-h-10 max-sm:px-4 max-sm:text-xs`;

  return (
    <>
      {banner.image && (
        <HeroPhoto src={banner.image} alt="" sizes={HERO_PHOTO_SIZES} ratio={banner.imageRatio} preload={preload} className={HERO_PHOTO_BOX} />
      )}
      <div className={`relative flex min-w-0 flex-1 flex-col justify-center px-4 py-4 sm:px-16 sm:py-6 ${dark ? "text-white" : "text-ink"}`}>
        {!banner.image && (
          // A soft ring motif so a text-only banner doesn't look empty.
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -end-16 -top-20 h-72 w-72 rounded-full border-[36px] ${dark ? "border-white/10" : "border-brand/10"} max-sm:hidden`}
          />
        )}
        {banner.eyebrow && (
          <p className={`relative truncate text-[11px] font-bold uppercase tracking-[0.16em] rtl:tracking-normal sm:text-xs ${dark ? "text-white/80" : "text-brand"}`}>
            {banner.eyebrow}
          </p>
        )}
        <h2 className="relative mt-1.5 line-clamp-3 text-lg font-extrabold leading-tight [overflow-wrap:anywhere] sm:mt-2 sm:text-3xl lg:text-[38px]">{banner.title}</h2>
        {banner.subtitle && (
          <p className={`relative mt-2 line-clamp-2 max-w-lg text-[13px] leading-relaxed sm:line-clamp-3 sm:text-base ${dark ? "text-white/85" : "text-ink-soft"}`}>
            {banner.subtitle}
          </p>
        )}
        {banner.countdownTo && <Countdown to={banner.countdownTo} labels={labels} dark={dark} className="relative mt-3 sm:mt-4" />}
        <div className="relative mt-4 sm:mt-5">
          {preview ? (
            <span className={buttonClass}>{cta}</span>
          ) : (
            <CampaignLink href={banner.href} className={buttonClass}>
              {cta}
            </CampaignLink>
          )}
        </div>
      </div>
    </>
  );
}
