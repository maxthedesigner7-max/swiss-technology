import type { ReactNode } from "react";
import Image from "@/components/image";
import { heroPhotoFit } from "@/lib/hero-photo-fit";

/**
 * A home-banner photo in its box. Landscape photos fill the box edge to edge;
 * tall or unusual shapes show whole on a plain light panel (see
 * `heroPhotoFit`). `ratio` is the photo's width ÷ height when known.
 * `children` are drawn over the photo (badges on phones). The photo never
 * moves or zooms: the page's largest paint is settled by the first slide's
 * photo, and later slides are the same size.
 */
export function HeroPhoto({
  src,
  alt,
  sizes,
  ratio,
  preload = false,
  className = "",
  children,
}: {
  src: string;
  alt: string;
  sizes: string;
  ratio?: number | null;
  /** The first slide's photo: fetched from the page head. */
  preload?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`relative isolate overflow-hidden bg-zinc-100 ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className={heroPhotoFit(ratio)} />
      {children}
    </div>
  );
}
