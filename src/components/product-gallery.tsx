"use client";

import Image from "@/components/image";
import { useState } from "react";

export function ProductGallery({
  images,
  name,
  badge,
}: {
  images: string[];
  name: string;
  badge?: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div>
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-line bg-surface">
        {current ? (
          <Image
            src={current}
            alt={`${name} — photo ${active + 1}`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-faint">No image available</div>
        )}

        {badge && <span className="badge absolute left-4 top-4 bg-white/95 text-ink shadow-sm">{badge}</span>}

        {images.length > 1 && (
          <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white">
            {active + 1} / {images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`View photo ${index + 1}`}
              aria-current={index === active}
              className={`relative aspect-square overflow-hidden rounded-xl border bg-surface transition ${
                index === active ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-faint"
              }`}
            >
              <Image src={src} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
