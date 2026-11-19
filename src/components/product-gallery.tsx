"use client";

import Image from "@/components/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRightIcon, CloseIcon, ExpandIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";

const ZOOM = 2;

/**
 * Product photos: the large picture cross-fades between shots, follows the
 * pointer with a 2× zoom on mouse devices (like the big stores' "roll over
 * to zoom"), and can be stepped through with the arrows, a swipe or the
 * thumbnails. Mirrored for Arabic.
 */
export function ProductGallery({
  images,
  name,
  badge,
}: {
  images: string[];
  name: string;
  badge?: string;
}) {
  const { dir, store } = useCopy();
  const rtl = dir === "rtl";
  const [active, setActive] = useState(0);
  const [zooming, setZooming] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<number | null>(null);
  const count = images.length;
  const go = useCallback((next: number) => setActive(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (!lightbox) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(false);
      else if (event.key === "ArrowLeft") go(active + (rtl ? 1 : -1));
      else if (event.key === "ArrowRight") go(active + (rtl ? -1 : 1));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox, active, rtl, go]);

  // The zoom origin follows the pointer; set on the element directly so moving doesn't re-render.
  const follow = (event: React.MouseEvent) => {
    const element = frame.current;
    if (!element) return;
    const box = element.getBoundingClientRect();
    element.style.setProperty("--zx", `${((event.clientX - box.left) / box.width) * 100}%`);
    element.style.setProperty("--zy", `${((event.clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <div>
      <div
        ref={frame}
        className={`group relative aspect-square w-full overflow-hidden rounded-2xl border border-line bg-surface ${
          zooming ? "cursor-zoom-out" : "cursor-zoom-in"
        }`}
        onMouseEnter={() => setZooming(true)}
        onMouseLeave={() => setZooming(false)}
        onMouseMove={follow}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") swipeStart.current = event.clientX;
        }}
        onPointerUp={(event) => {
          const start = swipeStart.current;
          swipeStart.current = null;
          if (start === null || count < 2) return;
          const dx = event.clientX - start;
          if (Math.abs(dx) > 40) go(active + ((dx < 0) !== rtl ? 1 : -1));
        }}
      >
        {count > 0 ? (
          images.map((src, index) => (
            <Image
              key={src}
              src={src}
              alt={`${name} — photo ${index + 1}`}
              fill
              priority={index === 0}
              sizes="(max-width: 1024px) 100vw, 900px"
              aria-hidden={index !== active}
              className={`object-cover transition-[opacity,transform] duration-500 ease-[var(--ease-out)] [transform-origin:var(--zx,50%)_var(--zy,50%)] ${
                index === active ? "opacity-100" : "opacity-0"
              } ${index === active && zooming ? "[@media(hover:hover)]:scale-[var(--zoom)]" : "scale-100"}`}
              style={{ ["--zoom" as string]: ZOOM }}
            />
          ))
        ) : (
          <div className="grid h-full place-items-center text-sm text-faint">No image available</div>
        )}

        {count > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox(true);
            }}
            aria-label={rtl ? "تكبير الصورة ملء الشاشة" : "Expand photo to fullscreen"}
            className="absolute end-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white hover:scale-105"
          >
            <ExpandIcon className="h-4 w-4" />
          </button>
        )}

        {badge && (
          <span className="badge absolute start-4 top-4 bg-white/95 text-ink shadow-sm transition-opacity duration-300 group-hover:opacity-0">
            {badge}
          </span>
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(active - 1)}
              aria-label={store.previous}
              className="absolute start-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-md transition duration-300 hover:scale-105 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronRightIcon className="h-5 w-5 -scale-x-100 rtl:scale-x-100" />
            </button>
            <button
              type="button"
              onClick={() => go(active + 1)}
              aria-label={store.next}
              className="absolute end-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-md transition duration-300 hover:scale-105 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronRightIcon className="h-5 w-5 rtl:-scale-x-100" />
            </button>
            <span className="absolute bottom-4 end-4 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur" dir="ltr">
              {active + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`View photo ${index + 1}`}
              aria-current={index === active}
              className={`relative aspect-square overflow-hidden rounded-xl border bg-surface transition duration-300 ${
                index === active ? "border-brand ring-2 ring-brand/25" : "border-line opacity-70 hover:border-faint hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightbox && count > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={name}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white backdrop-blur-md anim-fade"
          onClick={() => setLightbox(false)}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between p-4 sm:px-6"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="min-w-0 truncate text-sm font-semibold text-white/90">{name}</p>
            <button
              type="button"
              onClick={() => setLightbox(false)}
              aria-label={rtl ? "إغلاق" : "Close fullscreen"}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Main preview */}
          <div
            className="relative flex flex-1 items-center justify-center p-4 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-square max-h-[75vh] w-full max-w-3xl overflow-hidden rounded-2xl">
              <Image
                src={images[active]}
                alt={`${name} — photo ${active + 1}`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 1200px"
                className="object-contain"
              />
            </div>

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(active - 1)}
                  aria-label={store.previous}
                  className="absolute start-4 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/25 sm:start-8"
                >
                  <ChevronRightIcon className="h-6 w-6 -scale-x-100 rtl:scale-x-100" />
                </button>
                <button
                  type="button"
                  onClick={() => go(active + 1)}
                  aria-label={store.next}
                  className="absolute end-4 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/25 sm:end-8"
                >
                  <ChevronRightIcon className="h-6 w-6 rtl:-scale-x-100" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail row */}
          {count > 1 && (
            <div
              className="flex justify-center gap-2 overflow-x-auto p-4"
              onClick={(e) => e.stopPropagation()}
            >
              {images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActive(index)}
                  className={`relative aspect-square h-14 w-14 shrink-0 overflow-hidden rounded-lg border transition ${
                    index === active ? "border-brand ring-2 ring-brand" : "border-white/20 opacity-60 hover:opacity-100"
                  }`}
                >
                  <Image src={src} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
