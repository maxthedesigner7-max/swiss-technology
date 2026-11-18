"use client";

import Image from "@/components/image";
import Link from "next/link";
import { ArrowRightIcon, CartIcon, MinusIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { formatAED } from "@/lib/format";
import { cityName } from "@/lib/site";
import { deliveryFeeForStore, type StoreSettings } from "@/lib/store-config";
import { useCart } from "@/lib/use-cart";
import { useProductsBySlugs } from "@/lib/use-products-by-slugs";
import { useCopy } from "@/i18n/provider";

export function CartView({ settings }: { settings: StoreSettings }) {
  const { lines, ready, setQty, remove, clear } = useCart();
  const copy = useCopy();
  const base = copy.base;
  const { products, loading, error, retry } = useProductsBySlugs(
    lines.map((line) => line.slug).join(","),
    ready,
  );

  const rows = lines.map((line) => ({
    ...line,
    product: products.find((product) => product.slug === line.slug),
  }));
  const available = rows.filter((row) => row.product && row.product.stock > 0);
  const subtotal = available.reduce((sum, row) => sum + (row.product?.price ?? 0) * row.qty, 0);
  const itemCount = available.reduce((sum, row) => sum + row.qty, 0);
  // The estimate uses the store's own settings; with delivery off it's a free pickup.
  const delivery = deliveryFeeForStore(subtotal, settings.deliveryEnabled ? "delivery" : "pickup", settings);
  const hasUnavailable = rows.some((row) => !row.product || row.product.stock < 1);

  if (!ready) {
    return (
      <div className="container-page min-h-[30.75rem] py-16">
        {/* The empty-cart card without its contents: the same box fills in once the cart is read. */}
        <div
          className="grid min-h-[22.75rem] place-items-center rounded-3xl border border-dashed border-line bg-gradient-to-b from-surface to-white px-6 py-20 text-center"
          aria-hidden="true"
        />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container-page min-h-[30.75rem] py-16">
        <div className="grid min-h-[22.75rem] place-items-center rounded-3xl border border-dashed border-line bg-gradient-to-b from-surface to-white px-6 py-20 text-center">
          <span className="animate-float grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand shadow-lg shadow-ink/10 ring-1 ring-line">
            <CartIcon className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-ink">{copy.cart.empty}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {copy.cart.emptyHint}
          </p>
          <Link href={`${base}/shop`} className="btn btn-primary mt-5">
            {copy.cart.browse}
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container-page min-h-[30.75rem] py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-3">
            {Array.from({ length: Math.min(lines.length, 3) }).map((_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-2xl border border-line bg-surface" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-page min-h-[30.75rem] py-16">
        <div className="grid min-h-[22.75rem] place-items-center rounded-3xl border border-dashed border-line bg-gradient-to-b from-surface to-white px-6 py-20 text-center">
          <h2 className="text-base font-semibold text-ink">{copy.cart.loadError}</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">{copy.cart.loadErrorHint}</p>
          <button type="button" onClick={retry} className="btn btn-outline mt-5">
            {copy.cart.tryAgain}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page min-h-[30.75rem] py-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted">
          <strong className="font-semibold text-ink">{itemCount}</strong>{" "}
          {itemCount === 1 ? copy.cart.deviceOne : copy.cart.deviceMany} {copy.cart.inYourCart}
        </p>
        <button type="button" onClick={clear} className="text-xs font-medium text-muted hover:text-brand">
          {copy.cart.clearCart}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div className="space-y-3">
          {rows.map((row) => {
            const product = row.product;
            const image = product?.images?.[0];
            const overStock = product ? row.qty > product.stock : false;

            return (
              <div key={row.slug} className="card flex gap-4 p-4">
                <Link
                  href={product ? `${base}/products/${product.slug}` : "#"}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-surface"
                >
                  {image ? (
                    <Image src={image} alt={product?.name ?? ""} fill sizes="96px" className="object-cover" />
                  ) : (
                    <span className="grid h-full place-items-center text-[10px] text-faint">{copy.cart.noImage}</span>
                  )}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {product ? (
                        <Link
                          href={`${base}/products/${product.slug}`}
                          className="line-clamp-2 text-sm font-semibold text-ink transition hover:text-brand"
                        >
                          {product.name}
                        </Link>
                      ) : (
                        <p className="text-sm font-semibold text-muted">{copy.cart.noLongerAvailable}</p>
                      )}
                      <p className="mt-0.5 text-xs text-faint">
                        {product
                          ? [product.condition, product.storage, product.color].filter(Boolean).join(" · ")
                          : copy.cart.removedFromShop}
                      </p>
                      {overStock && (
                        <p className="mt-1 text-xs font-medium text-amber-600">
                          {copy.cart.onlyLeft.replace("{n}", String(product?.stock ?? 0))}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => remove(row.slug)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-red-50 hover:text-red-600"
                      aria-label={copy.cart.removeFromCart.replace("{name}", product?.name ?? row.slug)}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="inline-flex items-center rounded-lg border border-line">
                      <button
                        type="button"
                        onClick={() => setQty(row.slug, row.qty - 1)}
                        className="grid h-8 w-8 place-items-center text-muted transition hover:text-ink disabled:opacity-40"
                        aria-label={copy.cart.decreaseQuantity}
                        disabled={row.qty <= 1}
                      >
                        <MinusIcon className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-ink">{row.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(row.slug, row.qty + 1)}
                        className="grid h-8 w-8 place-items-center text-muted transition hover:text-ink disabled:opacity-40"
                        aria-label={copy.cart.increaseQuantity}
                        disabled={product ? row.qty >= Math.min(product.stock, 10) : true}
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-bold text-ink">
                        {formatAED((product?.price ?? 0) * row.qty)}
                      </p>
                      {row.qty > 1 && product && (
                        <p className="text-[11px] text-faint">{formatAED(product.price)} each</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="card sticky top-[86px] p-5">
          <h2 className="text-sm font-semibold text-ink">{copy.cart.orderSummary}</h2>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted">{copy.cart.subtotal}</dt>
              <dd className="font-semibold text-ink">{formatAED(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">{settings.deliveryEnabled ? copy.cart.delivery : copy.cart.pickup}</dt>
              <dd className="font-semibold text-ink">{delivery === 0 ? copy.cart.free : formatAED(delivery)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-2 text-base">
              <dt className="font-semibold text-ink">{copy.cart.total}</dt>
              <dd className="font-bold text-ink">{formatAED(subtotal + delivery)}</dd>
            </div>
          </dl>

          <p className="mt-3 rounded-lg bg-surface px-3 py-2 text-[11px] leading-relaxed text-muted">
            {!settings.deliveryEnabled
              ? copy.cart.pickupHint.replace("{city}", cityName(settings.city, copy.locale))
              : settings.freeDeliveryOver <= 0
                ? copy.cart.pickupHint.replace("{city}", cityName(settings.city, copy.locale))
                : subtotal >= settings.freeDeliveryOver
                  ? copy.cart.freeDeliveryHint
                  : copy.cart.deliveryOverHint
                      .replace("{amount}", formatAED(settings.freeDeliveryOver))
                      .replace("{city}", cityName(settings.city, copy.locale))}
          </p>

          {hasUnavailable && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Remove the unavailable items to continue to checkout.
            </p>
          )}

          {available.length > 0 ? (
            <Link href={`${base}/checkout`} className="btn btn-primary mt-4 w-full">
              {copy.cart.proceedToCheckout}
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          ) : (
            <span className="btn btn-primary mt-4 w-full cursor-not-allowed opacity-50">{copy.cart.proceedToCheckout}</span>
          )}

          <Link
            href={`${base}/shop`}
            className="mt-3 block text-center text-xs font-medium text-muted transition hover:text-brand"
          >
            {copy.cart.continueShopping}
          </Link>

          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-line pt-3 text-[11px] text-faint">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {copy.header.everyDevice}
          </div>
        </aside>
      </div>
    </div>
  );
}
