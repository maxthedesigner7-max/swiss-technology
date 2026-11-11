"use client";

import Image from "@/components/image";
import Link from "next/link";
import { formatAED } from "@/lib/format";
import type { ProductView } from "@/lib/queries";
import { useCategoryLabel } from "@/components/categories-provider";
import { cardSpecLine } from "@/lib/pc-specs";
import { CONDITION_STYLES } from "@/lib/site";
import { WishlistButton } from "@/components/wishlist-button";
import { AddToCartButton } from "@/components/add-to-cart";
import { useCopy } from "@/i18n/provider";
import { stagger } from "@/components/premium";

/** `index` is the card's position in its grid, used to stagger the scroll reveal across a row. */
export function ProductCard({
  product,
  priority = false,
  index = 0,
}: {
  product: ProductView;
  priority?: boolean;
  index?: number;
}) {
  const copy = useCopy();
  const categoryLabel = useCategoryLabel();
  const base = copy.base;
  const color = copy.locale === "ar" ? (product.colorAr || product.color) : product.color;
  const image = product.images[0];
  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round((1 - product.price / product.oldPrice) * 100)
      : 0;

  return (
    <article
      data-reveal
      style={stagger(index % 4)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(17,18,20,0.04)] transition duration-300 hover:-translate-y-1 hover:border-brand/20 hover:shadow-[0_26px_60px_-30px_rgba(17,18,20,0.45)]"
    >
      <Link
        href={`${base}/products/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-surface"
        tabIndex={-1}
        aria-hidden="true"
      >
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-xs text-faint">{copy.product.noImage}</div>
        )}

        <span className={`badge absolute left-2 top-2 sm:left-3 sm:top-3 ${CONDITION_STYLES[product.condition] ?? "bg-zinc-100 text-zinc-600"}`}>
          {(copy.conditions as Record<string, string>)[product.condition] ?? product.condition}
        </span>

        <span
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100"
          aria-hidden="true"
        />

        {discount > 0 && (
          <span className="absolute bottom-2 left-2 rounded-md bg-gradient-to-r from-brand to-orange-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-md shadow-brand/30 sm:bottom-3 sm:left-3">
            −{discount}%
          </span>
        )}
      </Link>

      <WishlistButton slug={product.slug} name={product.name} className="absolute right-2 top-2 sm:right-3 sm:top-3" />

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
          {product.brand} · {categoryLabel(product.category)}
        </p>
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink">
          <Link href={`${base}/products/${product.slug}`} className="transition hover:text-brand">
            {product.name}
          </Link>
        </h3>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] font-bold text-ink">{formatAED(product.price)}</span>
          {product.oldPrice && product.oldPrice > product.price && (
            <span className="text-xs text-faint line-through">{formatAED(product.oldPrice)}</span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11px] text-muted">
          <span className="truncate">
            {cardSpecLine(product, "RAM") ?? ([product.storage, color].filter(Boolean).join(" · ") || copy.product.certifiedPreOwned)}
          </span>
          <span className={product.stock > 0 ? "shrink-0 font-medium text-emerald-600" : "shrink-0 text-faint"}>
            {product.stock > 0 ? copy.product.inStock : copy.product.sold}
          </span>
        </div>

        <div className="mt-3">
          <AddToCartButton slug={product.slug} stock={product.stock} />
        </div>
      </div>
    </article>
  );
}
