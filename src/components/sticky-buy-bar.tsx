"use client";

import { useEffect, useState } from "react";
import { AddToCartButton } from "@/components/add-to-cart";
import { WhatsAppIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";

/**
 * Phone/tablet bar pinned to the bottom of a product page. It slides in once
 * the page's own buy buttons (`targetId`) have scrolled up behind the header,
 * keeping the price and Add to cart one tap away while reading the details,
 * and slides out again when the footer comes into view so it never covers it.
 */
export function StickyBuyBar({
  targetId,
  slug,
  stock,
  name,
  price,
  whatsappHref,
}: {
  targetId: string;
  slug: string;
  stock: number;
  name: string;
  price: string;
  whatsappHref: string;
}) {
  const copy = useCopy();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const actions = document.getElementById(targetId);
    if (!actions) return;
    const header = document.querySelector("header");
    const footer = document.querySelector("footer");

    // Positions are measured on every scroll (once per frame) rather than with
    // an IntersectionObserver: a jump such as scroll-to-top can carry the
    // buttons from above the viewport to below it without ever intersecting,
    // which an observer never reports, leaving the bar stuck open.
    let frame = 0;
    const update = () => {
      frame = 0;
      // The sticky header covers the top of the viewport, so buttons that have
      // slid underneath it already count as scrolled away.
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
      const actionsAbove = actions.getBoundingClientRect().bottom <= headerBottom;
      const footerInView = footer ? footer.getBoundingClientRect().top < window.innerHeight : false;
      setVisible(actionsAbove && !footerInView);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [targetId]);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 shadow-[0_-12px_30px_-18px_rgba(0,0,0,0.35)] backdrop-blur transition-transform duration-300 lg:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      aria-hidden={!visible}
      inert={!visible}
    >
      <div className="container-page flex items-center gap-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0 flex-1">
          {/* Names are usually English, so on the Arabic site let them run LTR and
              cut at the end ("MacBook Air 13…"), not the start ("…cBook Air 13"). */}
          <p dir="auto" className={`truncate text-xs text-muted ${copy.locale === "ar" ? "text-right" : ""}`}>
            {name}
          </p>
          <p className="text-base font-bold text-ink">{price}</p>
        </div>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-whatsapp shrink-0 px-3"
          aria-label={copy.product.chatOnWhatsapp}
          title={copy.product.chatOnWhatsapp}
        >
          <WhatsAppIcon className="h-[18px] w-[18px]" />
        </a>
        <AddToCartButton slug={slug} stock={stock} variant="detail" className="shrink-0" />
      </div>
    </div>
  );
}
