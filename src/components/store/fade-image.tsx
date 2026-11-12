"use client";

import Image from "@/components/image";
import { useState, type ComponentProps } from "react";

/**
 * A photo that fades in once it has loaded instead of popping in, over a
 * shimmer while it downloads. Same props as next/image (use `fill`).
 */
export function FadeImage({ className = "", onLoad, alt, ...props }: ComponentProps<typeof Image>) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <span className="skeleton absolute inset-0 rounded-none" aria-hidden="true" />}
      <Image
        {...props}
        alt={alt}
        onLoad={(event) => {
          setLoaded(true);
          onLoad?.(event);
        }}
        className={`${className} transition-[opacity,transform] duration-700 ease-[var(--ease-out)] ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}
