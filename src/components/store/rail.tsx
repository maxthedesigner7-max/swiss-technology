"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";

/**
 * A horizontal shelf of cards (see `.rail` in globals.css) with round arrow
 * buttons at its ends, like the big stores' product carousels. Swipe or
 * scroll on touch; the arrows page by a screenful and hide at either end.
 * Mirrored for Arabic.
 */
export function Rail({
  children,
  label,
  variant = "products",
  className = "",
}: {
  children: ReactNode;
  label: string;
  /** products: 2 → 5 per row; wide: tall story cards; half: 2 → 3 in a narrower column. */
  variant?: "products" | "wide" | "half";
  className?: string;
}) {
  const { dir, store } = useCopy();
  const rtl = dir === "rtl";
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      // scrollLeft runs negative in right-to-left layouts.
      const travelled = Math.abs(element.scrollLeft);
      const room = element.scrollWidth - element.clientWidth;
      setEdges({ start: travelled <= 4, end: travelled >= room - 4 });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    element.addEventListener("scroll", schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const page = (direction: 1 | -1) => {
    const element = track.current;
    if (!element) return;
    const distance = element.clientWidth * 0.9 * direction * (rtl ? -1 : 1);
    element.scrollBy({ left: distance, behavior: "smooth" });
  };

  const arrow =
    "absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-rule bg-white/95 text-ink shadow-[0_6px_18px_-6px_rgba(0,0,0,0.3)] backdrop-blur transition duration-300 ease-[var(--ease-out)] hover:scale-105 hover:border-ink sm:grid";
  const hiddenArrow = "pointer-events-none scale-90 opacity-0";
  const variantClass = variant === "wide" ? "rail-wide" : variant === "half" ? "rail-half" : "";
  // Fade the side(s) where more cards wait, so the shelf reads as scrollable.
  const fadeLeft = rtl ? !edges.end : !edges.start;
  const fadeRight = rtl ? !edges.start : !edges.end;
  const mask = `linear-gradient(to right, ${fadeLeft ? "transparent 0, #000 40px" : "#000 0"}, ${
    fadeRight ? "#000 calc(100% - 40px), transparent 100%" : "#000 100%"
  })`;

  return (
    <div className={`relative ${className}`}>
      <div
        ref={track}
        className={`rail ${variantClass} scroll-smooth`}
        role="region"
        aria-label={label}
        tabIndex={0}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => page(-1)}
        className={`${arrow} -start-3 lg:-start-5 ${edges.start ? hiddenArrow : ""}`}
        aria-label={store.previous}
        aria-hidden={edges.start}
        tabIndex={edges.start ? -1 : 0}
      >
        <ChevronRightIcon className="h-5 w-5 -scale-x-100 rtl:scale-x-100" />
      </button>
      <button
        type="button"
        onClick={() => page(1)}
        className={`${arrow} -end-3 lg:-end-5 ${edges.end ? hiddenArrow : ""}`}
        aria-label={store.next}
        aria-hidden={edges.end}
        tabIndex={edges.end ? -1 : 0}
      >
        <ChevronRightIcon className="h-5 w-5 rtl:-scale-x-100" />
      </button>
    </div>
  );
}
