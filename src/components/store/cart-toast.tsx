"use client";

import Image from "@/components/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";
import { formatAED } from "@/lib/format";

/** Fired by the Add to cart buttons once a device is in the cart. */
export const CART_ADDED_EVENT = "swt:cart-added";

export function announceCartAdd(slug: string) {
  window.dispatchEvent(new CustomEvent(CART_ADDED_EVENT, { detail: { slug } }));
}

type Item = { name: string; price: number; image: string | null };
type Toast = { id: number; slug: string; path: string; item: Item | null };

const VISIBLE_MS = 4500;

/**
 * The confirmation that slides in under the header after Add to cart: the
 * device's photo, name and price with View cart and Checkout. It closes by
 * itself after a few seconds (the bar along its foot shows the time left),
 * stays while hovered, and goes away on navigation or with Escape.
 */
export function CartToast() {
  const copy = useCopy();
  const t = copy.store;
  const base = copy.base;
  const pathname = usePathname();
  const [toast, setToast] = useState<Toast | null>(null);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const onAdd = (event: Event) => {
      const slug = (event as CustomEvent<{ slug: string }>).detail?.slug;
      if (!slug) return;
      const id = Date.now();
      setToast({ id, slug, path: window.location.pathname, item: null });
      fetch(`/api/products?slugs=${encodeURIComponent(slug)}`)
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => {
          const product = data?.products?.[0];
          if (!product) return;
          const item: Item = { name: product.name, price: product.price, image: product.images?.[0] ?? null };
          setToast((current) => (current && current.id === id ? { ...current, item } : current));
        })
        .catch(() => {});
    };
    window.addEventListener(CART_ADDED_EVENT, onAdd);
    return () => window.removeEventListener(CART_ADDED_EVENT, onAdd);
  }, []);

  const visible = toast !== null && toast.path === pathname;

  useEffect(() => {
    if (!visible || held) return;
    const timer = window.setTimeout(() => setToast(null), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [visible, held, toast?.id]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setToast(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible]);

  if (!visible || !toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="anim-toast fixed inset-x-3 top-[64px] z-[55] overflow-hidden rounded-xl border border-rule bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] print:hidden sm:inset-x-auto sm:end-6 sm:w-[380px] lg:top-[80px]"
      style={{ ["--toast-ms" as string]: `${VISIBLE_MS}ms` }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <p className="flex items-center gap-2 text-sm font-bold text-deal">
          <span className="anim-bump grid h-5 w-5 place-items-center rounded-full bg-deal text-white">
            <CheckIcon className="h-3 w-3" />
          </span>
          {t.addedTitle}
        </p>
        <button
          type="button"
          onClick={() => setToast(null)}
          className="grid h-7 w-7 place-items-center rounded text-ink-soft transition hover:bg-surface"
          aria-label={t.closeNotice}
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center gap-3 p-4">
        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-surface">
          {toast.item?.image ? (
            <Image src={toast.item.image} alt="" fill sizes="64px" className="anim-fade object-cover" />
          ) : (
            <span className="skeleton absolute inset-0" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          {toast.item ? (
            <>
              <span className="line-clamp-2 text-sm text-ink" dir="auto">
                {toast.item.name}
              </span>
              <span className="mt-1 block text-[15px] font-extrabold text-ink">{formatAED(toast.item.price)}</span>
            </>
          ) : (
            <>
              <span className="skeleton block h-3.5 w-4/5" />
              <span className="skeleton mt-2 block h-3.5 w-1/3" />
            </>
          )}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 px-4 pb-4">
        <Link href={`${base}/cart`} className="btn btn-outline w-full" onClick={() => setToast(null)}>
          {t.viewCart}
        </Link>
        <Link href={`${base}/checkout`} className="btn-cta w-full" onClick={() => setToast(null)}>
          {t.checkout}
        </Link>
      </div>

      <span
        className={`toast-timer absolute inset-x-0 bottom-0 block h-[3px] bg-brand ${held ? "[animation-play-state:paused]" : ""}`}
        aria-hidden="true"
      />
    </div>
  );
}
