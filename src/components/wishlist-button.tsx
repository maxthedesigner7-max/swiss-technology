"use client";

import { useState } from "react";
import { useWishlist } from "@/lib/use-wishlist";
import { HeartIcon } from "@/components/icons";
import { useCopy } from "@/i18n/provider";

export function WishlistButton({
  slug,
  name,
  className = "",
  variant = "icon",
}: {
  slug: string;
  name: string;
  className?: string;
  variant?: "icon" | "full";
}) {
  const { has, toggle, ready } = useWishlist();
  const copy = useCopy();
  const active = ready && has(slug);
  // Counts the visitor's own taps, so only those (not a page load) make the heart pop.
  const [taps, setTaps] = useState(0);
  const press = () => {
    toggle(slug);
    setTaps((count) => count + 1);
  };
  const pop = taps > 0 && active;

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={press}
        aria-pressed={active}
        className={`btn btn-outline ${className}`}
      >
        <span key={taps} className={pop ? "anim-pop inline-flex text-brand" : active ? "inline-flex text-brand" : "inline-flex"}>
          <HeartIcon className="h-4 w-4" filled={active} />
        </span>
        {active ? copy.wishlist.saved_ : copy.wishlist.save}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={press}
      aria-label={
        active
          ? copy.wishlist.removeFrom.replace("{name}", name)
          : copy.wishlist.saveTo.replace("{name}", name)
      }
      aria-pressed={active}
      title={active ? copy.wishlist.remove : copy.wishlist.save}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink shadow-sm ring-1 ring-black/5 backdrop-blur transition duration-200 hover:scale-110 hover:text-brand active:scale-95 ${active ? "text-brand" : ""} ${className}`}
    >
      <span key={taps} className={pop ? "anim-pop grid" : "grid"}>
        <HeartIcon className="h-[18px] w-[18px]" filled={active} />
      </span>
    </button>
  );
}
