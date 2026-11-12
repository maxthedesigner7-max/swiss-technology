"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRightIcon, WhatsAppIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { whatsappLink } from "@/lib/site";

const SHOW_TOP_AFTER = 900;

/**
 * The buttons floating in the page corner: WhatsApp (with a slow pulse ring
 * and a label that slides out on hover) and, once the visitor has scrolled a
 * good way down, a back-to-top button. Product pages on phones already have
 * WhatsApp in their sticky buy bar, so it steps aside there; checkout keeps
 * the screen clear.
 */
export function FloatingActions() {
  const copy = useCopy();
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      setShowTop(window.scrollY > SHOW_TOP_AFTER);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  if (pathname.endsWith("/checkout")) return null;
  const productPage = pathname.includes("/products/");

  return (
    <div
      className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] end-4 z-40 flex flex-col items-end gap-3 print:hidden sm:end-6 ${
        productPage ? "max-lg:bottom-24" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label={copy.store.backToTop}
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
        className={`grid h-11 w-11 place-items-center rounded-full border border-rule bg-white text-ink shadow-[0_8px_20px_-8px_rgba(0,0,0,0.35)] transition duration-300 ease-[var(--ease-out)] hover:border-ink ${
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <ChevronRightIcon className="h-5 w-5 -rotate-90" />
      </button>

      <a
        href={whatsappLink("Hi Swiss Technology, I have a question about a device.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={copy.store.floatingWhatsapp}
        className={`group relative flex h-14 items-center rounded-full bg-wa text-white shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)] ring-4 ring-white transition-colors hover:bg-wa-dark ${
          productPage ? "max-lg:hidden" : ""
        }`}
      >
        {/* Slow pulse ring, skipped for reduced motion. */}
        <span className="absolute inset-0 rounded-full bg-wa opacity-40 motion-safe:animate-ping [animation-duration:2.8s]" aria-hidden="true" />
        <span className="relative grid h-14 w-14 place-items-center">
          <WhatsAppIcon className="h-8 w-8" />
        </span>
        <span className="relative max-w-0 overflow-hidden whitespace-nowrap text-sm font-bold transition-[max-width,padding] duration-500 ease-[var(--ease-out)] group-hover:max-w-56 group-hover:pe-5 group-focus-visible:max-w-56 group-focus-visible:pe-5">
          {copy.store.floatingWhatsapp}
        </span>
      </a>
    </div>
  );
}
