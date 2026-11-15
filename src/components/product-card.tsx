"use client";

import Image from "@/components/image";
import Link from "next/link";
import { formatAED } from "@/lib/format";
import type { ProductView } from "@/lib/queries";
import { cardSpecLine } from "@/lib/pc-specs";
import { CONDITION_STYLES } from "@/lib/site";
import { useState } from "react";
import { WishlistButton } from "@/components/wishlist-button";
import { AddToCartButton } from "@/components/add-to-cart";
import { CartIcon, CheckIcon, StarIcon, StoreIcon } from "@/components/icons";
import { announceCartAdd } from "@/components/store/cart-toast";
import { useCopy } from "@/i18n/provider";
import { useCart } from "@/lib/use-cart";

/** A price with a smaller "AED", the way retail price tags set it. */
export function Price({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`whitespace-nowrap ${className}`} dir="ltr">
      <span className="me-[0.2em] text-[0.68em] font-bold tracking-wide">AED</span>
      {value.toLocaleString("en-AE")}
    </span>
  );
}

/** Five stars, filled to the nearest whole star. */
export function RatingStars({ rating, className = "h-3.5 w-3.5" }: { rating: number; className?: string }) {
  const filled = Math.round(rating);
  return (
    <span className="flex" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((star) => (
        <StarIcon key={star} className={`${className} ${star < filled ? "text-ink" : "text-zinc-300"}`} />
      ))}
    </span>
  );
}

/**
 * A listing tile in the big-retailer style: photo, a small condition tag,
 * the letter-spaced discount line, a two-line name, rating, a bold price
 * over the struck-through old one, and a green service line. Flat — no
 * card border or shadow — so rows of them read as a shelf.
 *
 * `withCart` adds an Add to cart button (the wishlist uses it).
 */
export function ProductCard({
  product,
  priority = false,
  withCart = false,
}: {
  product: ProductView;
  priority?: boolean;
  /** Position in its grid; kept for callers, no longer used. */
  index?: number;
  withCart?: boolean;
}) {
  const copy = useCopy();
  const t = copy.store;
  const base = copy.base;
  const href = `${base}/products/${product.slug}`;
  const color = copy.locale === "ar" ? (product.colorAr || product.color) : product.color;
  const image = product.images[0];
  const discount =
    product.oldPrice && product.oldPrice > product.price ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const spec = cardSpecLine(product, "RAM") ?? [product.storage, color].filter(Boolean).join(" · ");
  const conditionTag = CONDITION_STYLES[product.condition]?.replace(/ring-1 ring-\S+/g, "") ?? "bg-zinc-100 text-zinc-700";
  const second = product.images[1];
  const [loaded, setLoaded] = useState(false);
  // The second photo is only fetched once the pointer first rests on the card.
  const [wantSecond, setWantSecond] = useState(false);
  const [secondReady, setSecondReady] = useState(false);
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <article
      className="group relative flex min-w-0 flex-col"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && second) setWantSecond(true);
      }}
    >
      <div className="relative">
      <Link prefetch={false}
        href={href}
        className={`relative block aspect-square overflow-hidden rounded-lg ${loaded || !image ? "bg-surface" : "skeleton"}`}
        tabIndex={-1}
        aria-hidden="true"
      >
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            // Top-of-page photos load first and show as soon as they arrive: hiding
            // them until JavaScript reports the load (for the fade) held back the
            // biggest thing on screen on phones. Photos further down still fade in.
            loading={priority ? "eager" : undefined}
            fetchPriority={priority ? "high" : undefined}
            onLoad={() => setLoaded(true)}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
            className={`object-cover transition-[opacity,transform] duration-700 ease-[var(--ease-out)] group-hover:scale-[1.05] ${
              loaded || priority ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : (
          <span className="grid h-full w-full place-items-center text-xs text-faint">{copy.product.noImage}</span>
        )}
        {second && wantSecond && (
          <Image
            src={second}
            alt=""
            fill
            onLoad={() => setSecondReady(true)}
            sizes="(max-width: 1024px) 33vw, 240px"
            className={`object-cover opacity-0 transition-opacity duration-500 ease-[var(--ease-out)] ${secondReady ? "group-hover:opacity-100" : ""}`}
          />
        )}
        {product.stock <= 0 && <span className="absolute inset-0 bg-white/50" aria-hidden="true" />}
      </Link>

      {/* Quick add for mouse users: slides up from the photo's corner on hover (touch screens skip it). */}
      {product.stock > 0 && !withCart && (
        <button
          type="button"
          onClick={() => {
            add(product.slug, 1);
            announceCartAdd(product.slug);
            setAdded(true);
            window.setTimeout(() => setAdded(false), 1600);
          }}
          aria-label={t.quickAdd.replace("{name}", product.name)}
          title={copy.product.addToCart}
          className={`absolute bottom-2 end-2 grid h-10 w-10 place-items-center rounded-full shadow-lg transition-all duration-300 ease-[var(--ease-out)] focus-visible:translate-y-0 focus-visible:opacity-100 [@media(hover:none)]:hidden ${
            added ? "translate-y-0 bg-deal text-white opacity-100" : "translate-y-2 bg-white text-ink opacity-0 hover:bg-brand hover:text-white group-hover:translate-y-0 group-hover:opacity-100"
          }`}
        >
          {added ? <CheckIcon className="anim-pop h-[18px] w-[18px]" /> : <CartIcon className="h-[18px] w-[18px]" />}
        </button>
      )}
      </div>

      <div className="pointer-events-none absolute start-2 top-2 flex flex-col items-start gap-1">
        <span className={`rounded-sm px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide rtl:tracking-normal ${conditionTag}`}>
          {(copy.conditions as Record<string, string>)[product.condition] ?? product.condition}
        </span>
        {product.stock === 1 && (
          <span className="rounded-sm bg-ink px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white rtl:tracking-normal">
            {t.onlyOne}
          </span>
        )}
      </div>

      <WishlistButton slug={product.slug} name={product.name} className="absolute end-2 top-2" />

      <div className="flex flex-1 flex-col pt-3">
        <p className="deal-text h-4 leading-4">{discount > 0 ? t.off.replace("{n}", String(discount)) : ""}</p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-ink">
          <Link prefetch={false} href={href} className="transition-colors hover:text-brand" dir="auto">
            {product.name}
          </Link>
        </h3>

        <div className="mt-2 flex h-4 items-center gap-1.5 text-xs text-muted">
          {product.rating != null && product.reviewCount > 0 ? (
            <>
              <RatingStars rating={product.rating} className="h-3 w-3" />
              <span className="font-semibold text-ink-soft">{product.rating.toFixed(1)}</span>
            </>
          ) : (
            <span className="truncate" dir="auto">
              {spec || copy.product.certifiedPreOwned}
            </span>
          )}
        </div>

        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2">
          <Price value={product.price} className="text-base font-extrabold text-ink" />
          {discount > 0 && product.oldPrice && <span className="text-xs text-faint line-through">{formatAED(product.oldPrice)}</span>}
        </p>

        <p className={`mt-1.5 flex items-center gap-1.5 text-xs font-semibold ${product.stock > 0 ? "text-deal" : "text-faint"}`}>
          {product.stock > 0 ? (
            <>
              <StoreIcon className="h-3.5 w-3.5" />
              {t.freePickup}
            </>
          ) : (
            t.soldOut
          )}
        </p>

        {withCart && (
          <div className="mt-3">
            <AddToCartButton slug={product.slug} stock={product.stock} />
          </div>
        )}
      </div>
    </article>
  );
}
