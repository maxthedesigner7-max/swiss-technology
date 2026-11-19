"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRightIcon, WhatsAppIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { isFocusedPage, showsBottomBar } from "@/lib/chrome";
import { whatsappLink } from "@/lib/site";

const SHOW_TOP_AFTER = 900;
// On phones the buttons slip away while the visitor scrolls down past this
// point, so they don't sit on the prices being read, and come back on any
// scroll up. Movements under TUCK_STEP px are ignored to avoid flicker.
const TUCK_AFTER = 160;
const TUCK_STEP = 8;

/**
 * The buttons floating in the page corner: WhatsApp (with a slow pulse ring
 * and a label that slides out on hover) and, once the visitor has scrolled a
 * good way down, a back-to-top button. On phones both sit above the bottom
 * bar (and above the product page's sticky buy bar); the cart and checkout
 * keep the screen clear. On phones the buttons hide while scrolling down.
 */
export function FloatingActions() {
  const copy = useCopy();
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);
  const [tucked, setTucked] = useState(false);

  useEffect(() => {
    let frame = 0;
    let lastY = window.scrollY;
    const measure = () => {
      frame = 0;
      const y = window.scrollY;
      setShowTop(y > SHOW_TOP_AFTER);
      if (y < TUCK_AFTER) {
        setTucked(false);
        lastY = y;
      } else if (Math.abs(y - lastY) > TUCK_STEP) {
        setTucked(y > lastY);
        lastY = y;
      }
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

  // The cart and checkout keep the screen clear (their slim header has a "Need help?" WhatsApp button).
  if (isFocusedPage(pathname)) return null;
  const productPage = pathname.includes("/products/");
  const barShown = showsBottomBar(pathname);

  return (
    <aside
      aria-label={copy.store.floatingWhatsapp}
      className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] end-4 z-40 flex flex-col items-end gap-3 transition duration-300 ease-[var(--ease-out)] print:hidden sm:end-6 ${
        productPage ? "max-lg:bottom-24" : barShown ? "max-lg:bottom-[calc(4.75rem+env(safe-area-inset-bottom))]" : ""
      } ${
        tucked
          ? "max-sm:pointer-events-none max-sm:translate-y-[calc(100%+2rem)] max-sm:opacity-0 max-sm:focus-within:pointer-events-auto max-sm:focus-within:translate-y-0 max-sm:focus-within:opacity-100"
          : ""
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
        className="group relative flex h-12 items-center rounded-full bg-wa text-white shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)] ring-2 ring-white transition-colors hover:bg-wa-dark sm:h-14 sm:ring-4"
      >
        {/* Slow pulse ring, skipped for reduced motion. */}
        <span className="absolute inset-0 rounded-full bg-wa opacity-40 motion-safe:animate-ping [animation-duration:2.8s]" aria-hidden="true" />
        <span className="relative grid h-12 w-12 place-items-center sm:h-14 sm:w-14">
          <WhatsAppIcon className="h-6 w-6 sm:h-8 sm:w-8" />
        </span>
        <span className="relative hidden max-w-0 overflow-hidden whitespace-nowrap text-sm font-bold transition-[max-width,padding] duration-500 ease-[var(--ease-out)] group-hover:max-w-56 group-hover:pe-5 group-focus-visible:max-w-56 group-focus-visible:pe-5 lg:inline">
          {copy.store.floatingWhatsapp}
        </span>
      </a>
    </aside>
  );
}
