"use client";

import { announceCartAdd } from "@/components/store/cart-toast";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartIcon, CheckIcon } from "@/components/icons";
import { useCart } from "@/lib/use-cart";
import { useCopy } from "@/i18n/provider";

export function AddToCartButton({
  slug,
  stock,
  variant = "card",
  className = "",
}: {
  slug: string;
  stock: number;
  variant?: "card" | "detail";
  className?: string;
}) {
  const { add } = useCart();
  const copy = useCopy();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // Cards sit two to a row on phones, so the card button is tighter below `sm`.
  const sizing = variant === "detail" ? "" : "w-full px-2 text-[13px] sm:px-[1.15rem] sm:text-sm";

  if (stock < 1) {
    return (
      <span className={`btn btn-outline cursor-not-allowed opacity-60 ${sizing} ${className}`} aria-disabled="true">
        {copy.product.outOfStock}
      </span>
    );
  }

  const base = variant === "detail" ? "btn btn-primary" : `btn btn-outline ${sizing}`;

  return (
    <button
      type="button"
      onClick={() => {
        add(slug, 1);
        announceCartAdd(slug);
        setAdded(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setAdded(false), 2000);
      }}
      className={`${base} ${added ? "border-emerald-300 bg-emerald-50 text-emerald-700" : ""} ${className}`}
    >
      {added ? <CheckIcon className="anim-pop h-4 w-4" /> : <CartIcon className="h-4 w-4" />}
      {added ? copy.product.addedToCart : copy.product.addToCart}
    </button>
  );
}

export function BuyNowButton({
  slug,
  stock,
  className = "",
}: {
  slug: string;
  stock: number;
  className?: string;
}) {
  const { add } = useCart();
  const copy = useCopy();
  const router = useRouter();

  if (stock < 1) return null;

  return (
    <button
      type="button"
      onClick={() => {
        add(slug, 1);
        router.push(`${copy.base}/checkout`);
      }}
      className={`btn btn-dark ${className}`}
    >
      {copy.product.buyNow}
    </button>
  );
}
