"use client";

import Image from "@/components/image";
import { useEffect, useRef, useState } from "react";
import { CartIcon, CheckIcon } from "@/components/icons";
import { announceCartAdd } from "@/components/store/cart-toast";
import { useCopy } from "@/i18n/provider";
import { addToCart } from "@/lib/use-cart";

/*
 * The only parts of a product card that run in the browser. The card itself
 * is drawn on the server (see product-card.tsx), so a page of cards costs a
 * phone a few small buttons to set up rather than a whole component per card.
 */

/** Quick add for mouse users: slides up from the photo's corner on hover (touch screens skip it). */
export function CardQuickAdd({ slug, name }: { slug: string; name: string }) {
  const copy = useCopy();
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        addToCart(slug, 1);
        announceCartAdd(slug);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }}
      aria-label={copy.store.quickAdd.replace("{name}", name)}
      title={copy.product.addToCart}
      className={`absolute bottom-2 end-2 z-[2] grid h-10 w-10 place-items-center rounded-full shadow-lg transition-all duration-300 ease-[var(--ease-out)] focus-visible:translate-y-0 focus-visible:opacity-100 [@media(hover:none)]:hidden ${
        added ? "translate-y-0 bg-deal text-white opacity-100" : "translate-y-2 bg-white text-ink opacity-0 hover:bg-brand hover:text-white group-hover:translate-y-0 group-hover:opacity-100"
      }`}
    >
      {added ? <CheckIcon className="anim-pop h-[18px] w-[18px]" /> : <CartIcon className="h-[18px] w-[18px]" />}
    </button>
  );
}

/**
 * The card's second photo, shown while a mouse rests on the card. Nothing is
 * downloaded until the pointer first enters the card, and touch screens never
 * fetch it. Place it inside the positioned photo box.
 */
export function CardSecondPhoto({ src, sizes }: { src: string; sizes: string }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [wanted, setWanted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const card = anchor.current?.closest("article");
    if (!card || !window.matchMedia("(hover: hover)").matches) return;
    const enter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") setWanted(true);
    };
    card.addEventListener("pointerenter", enter);
    return () => card.removeEventListener("pointerenter", enter);
  }, []);

  return (
    <span ref={anchor} className="contents">
      {wanted && (
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          onLoad={() => setReady(true)}
          className={`object-cover opacity-0 transition-opacity duration-500 ease-[var(--ease-out)] ${ready ? "group-hover:opacity-100" : ""}`}
        />
      )}
    </span>
  );
}
