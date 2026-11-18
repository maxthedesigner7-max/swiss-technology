"use client";

import Link from "next/link";
import { ArrowRightIcon, HeartIcon } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { useProductsBySlugs } from "@/lib/use-products-by-slugs";
import { useWishlist } from "@/lib/use-wishlist";
import { useCopy } from "@/i18n/provider";

/** `embedded` drops the page container, for use inside My account. */
export function WishlistView({ embedded = false }: { embedded?: boolean } = {}) {
  const copy = useCopy();
  const base = copy.base;
  const { slugs, ready, clear } = useWishlist();
  const { products, loading, error, retry } = useProductsBySlugs(slugs.join(","), ready);

  return (
    // A minimum height that fits the empty state, so the footer stays put while the saved list is read.
    <div className={embedded ? "min-h-[22rem] pt-5" : "container-page min-h-[27.75rem] py-10"}>
      {ready && slugs.length > 0 && (
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            <strong className="font-semibold text-ink">{slugs.length}</strong>{" "}
            {copy.wishlist.saved.replace("{n}", String(slugs.length))}
          </p>
          <button type="button" onClick={clear} className="text-xs font-medium text-muted hover:text-brand">
            {copy.wishlist.clear}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: Math.min(slugs.length, 4) }).map((_, index) => (
            <div key={index} className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard key={product.id} product={product} copy={copy} priority={index < 4} withCart />
          ))}
        </div>
      ) : error ? (
        <div className="grid place-items-center rounded-3xl border border-dashed border-line bg-gradient-to-b from-surface to-white px-6 py-20 text-center">
          <h2 className="text-base font-semibold text-ink">{copy.wishlist.loadError}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {copy.wishlist.loadErrorHint}
          </p>
          <button type="button" onClick={retry} className="btn btn-outline mt-5">
            {copy.cart.tryAgain}
          </button>
        </div>
      ) : ready ? (
        <div className="grid place-items-center rounded-3xl border border-dashed border-line bg-gradient-to-b from-surface to-white px-6 py-20 text-center">
          <span className="animate-float grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
            <HeartIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-ink">{copy.wishlist.empty}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {copy.wishlist.emptyHint}
          </p>
          <Link href={`${base}/shop`} className="btn btn-primary mt-5">
            {copy.wishlist.browse}
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
