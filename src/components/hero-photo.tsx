import type { ReactNode } from "react";
import Image from "@/components/image";

/**
 * A home-banner photo that always fits its box. The whole picture shows,
 * never cropped, centred on a blurred and enlarged copy of itself that fills
 * the rest of the box. Product photos come in every shape (wide laptop shots,
 * tall phone shots), and cropping them to the banner cut most of the device
 * off on phones.
 *
 * Both layers use the same source and sizes, so the browser downloads the
 * photo once. `children` are drawn over the photo (badges on phones).
 */
export function HeroPhoto({
  src,
  alt,
  sizes,
  preload = false,
  zoom = false,
  className = "",
  children,
}: {
  src: string;
  alt: string;
  sizes: string;
  /** The first slide's photo: fetched from the page head. */
  preload?: boolean;
  /** Slow settle-in zoom while the slide shows. */
  zoom?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`relative isolate overflow-hidden bg-zinc-200 ${className}`}>
      <Image src={src} alt="" aria-hidden="true" fill sizes={sizes} className="scale-125 object-cover opacity-90 blur-2xl saturate-150" />
      <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className={`object-contain ${zoom ? "ken-burns" : ""}`} />
      {children}
    </div>
  );
}
