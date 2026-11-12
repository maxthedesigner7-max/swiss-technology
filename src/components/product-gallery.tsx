"use client";

import Image from "@/components/image";
import { useRef, useState } from "react";
import { ChevronRightIcon } from "@/components/icons";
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
  const frame = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<number | null>(null);
  const count = images.length;
  const go = (next: number) => setActive(((next % count) + count) % count);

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
            <span className="absolute bottom-4 end-4 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur" dir="ltr">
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
    </div>
  );
}
