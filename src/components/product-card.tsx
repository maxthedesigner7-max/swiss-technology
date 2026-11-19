import Link from "next/link";
import { AddToCartButton } from "@/components/add-to-cart";
import { BatteryIcon, StarIcon } from "@/components/icons";
import { CardQuickAdd, CardSecondPhoto } from "@/components/product-card-actions";
import { StaticImage } from "@/components/static-image";
import { WishlistButton } from "@/components/wishlist-button";
import type { Copy } from "@/i18n/copy";
import { formatAED } from "@/lib/format";
import { cardSpecLine } from "@/lib/pc-specs";
import type { ProductView } from "@/lib/queries";
import { CONDITION_STYLES } from "@/lib/site";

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

/** "96%" when a listing's battery field holds a percentage (some say a word, such as "Excellent"). */
export function batteryPercent(battery: string | null | undefined): string | null {
  const match = battery?.trim().match(/^(\d{1,3})\s*%$/);
  return match && Number(match[1]) <= 100 ? `${Number(match[1])}%` : null;
}

const PHOTO_SIZES = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px";

/**
 * A listing tile in the big-retailer style: photo, a small condition tag (and
 * battery health for phones and watches), the letter-spaced discount line, a
 * two-line name, rating, a bold price over the struck-through old one, and a
 * green service line. Flat — no card border or shadow — so rows of them read
 * as a shelf. The name's link covers the whole card.
 *
 * Drawn on the server wherever a server component renders it, with only the
 * heart, quick add and hover photo running in the browser. Client components
 * can render it too, passing `useCopy()` as `copy`.
 *
 * `withCart` adds an Add to cart button (the wishlist uses it).
 */
export function ProductCard({
  product,
  copy,
  priority = false,
  withCart = false,
}: {
  product: ProductView;
  copy: Copy;
  priority?: boolean;
  /** Position in its grid; kept for callers, no longer used. */
  index?: number;
  withCart?: boolean;
}) {
  const t = copy.store;
  const href = `${copy.base}/products/${product.slug}`;
  const color = copy.locale === "ar" ? (product.colorAr || product.color) : product.color;
  const image = product.images[0];
  const second = product.images[1];
  const discount =
    product.oldPrice && product.oldPrice > product.price ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const spec = cardSpecLine(product, "RAM") ?? [product.storage, color].filter(Boolean).join(" · ");
  const conditionTag = CONDITION_STYLES[product.condition]?.replace(/ring-1 ring-\S+/g, "") ?? "bg-zinc-100 text-zinc-700";
  const battery = batteryPercent(product.battery);
  const [batteryBefore, batteryAfter = ""] = t.battery.split("{pct}");

  return (
    <article className="group relative isolate flex min-w-0 flex-col">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-surface">
        {image ? (
          <StaticImage
            src={image}
            alt=""
            fill
            sizes={PHOTO_SIZES}
            // Top-of-page photos load first; the rest wait until they're near the screen.
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.05]"
          />
        ) : (
          <span className="grid h-full w-full place-items-center text-xs text-faint">{copy.product.noImage}</span>
        )}
        {second && <CardSecondPhoto src={second} sizes={PHOTO_SIZES} />}
        {product.stock <= 0 && <span className="absolute inset-0 bg-white/50" aria-hidden="true" />}
        {product.stock > 0 && !withCart && <CardQuickAdd slug={product.slug} name={product.name} />}
      </div>

      <div className="pointer-events-none absolute start-2 top-2 z-[2] flex flex-col items-start gap-1">
        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-xs backdrop-blur-xs rtl:tracking-normal ${conditionTag}`}>
          {(copy.conditions as Record<string, string>)[product.condition] ?? product.condition}
        </span>
        {discount > 0 && (
          <span className="rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
            -{discount}%
          </span>
        )}
        {product.stock > 0 && product.stock <= 2 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            {product.stock === 1 ? (copy.locale === "ar" ? "آخر قطعة!" : "Only 1 left!") : t.onlyFew.replace("{n}", String(product.stock))}
          </span>
        )}
      </div>

      <WishlistButton slug={product.slug} name={product.name} className="absolute end-2 top-2 z-[2]" />

      <div className="flex flex-1 flex-col pt-3">
        <div className="flex items-center justify-between gap-1 text-xs text-muted">
          <span className="truncate text-[11px]" dir="auto">
            {spec || copy.product.certifiedPreOwned}
          </span>
          {battery && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
              <BatteryIcon className="h-2.5 w-2.5 text-emerald-600" />
              <span dir="ltr">{battery}</span>
            </span>
          )}
        </div>

        <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink">
          <Link
            prefetch={false}
            href={href}
            className="transition-colors after:absolute after:inset-0 after:z-[1] after:rounded-lg hover:text-brand"
            dir="auto"
          >
            {product.name}
          </Link>
        </h3>

        {/* The price and savings at the foot of the card */}
        <div className="mt-auto pt-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <Price value={product.price} className="text-base font-extrabold text-ink" />
            {discount > 0 && product.oldPrice && (
              <span className="text-xs text-faint line-through">{formatAED(product.oldPrice)}</span>
            )}
          </div>

          {discount > 0 && product.oldPrice && (
            <p className="mt-0.5 text-[11px] font-semibold text-deal">
              {copy.locale === "ar"
                ? `وفر ${formatAED(product.oldPrice - product.price)}`
                : `Save ${formatAED(product.oldPrice - product.price)}`}
            </p>
          )}

          {product.stock <= 0 && (
            <p className="mt-1 text-xs font-semibold text-faint">{t.soldOut}</p>
          )}
        </div>

        {withCart && (
          <div className="relative z-[2] mt-3">
            <AddToCartButton slug={product.slug} stock={product.stock} />
          </div>
        )}
      </div>
    </article>
  );
}
