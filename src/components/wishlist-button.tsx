"use client";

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

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={() => toggle(slug)}
        aria-pressed={active}
        className={`btn btn-outline ${className}`}
      >
        <HeartIcon className="h-4 w-4" filled={active} />
        {active ? copy.wishlist.saved_ : copy.wishlist.save}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-label={
        active
          ? copy.wishlist.removeFrom.replace("{name}", name)
          : copy.wishlist.saveTo.replace("{name}", name)
      }
      aria-pressed={active}
      title={active ? copy.wishlist.remove : copy.wishlist.save}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink shadow-sm ring-1 ring-black/5 backdrop-blur transition hover:text-brand ${active ? "text-brand" : ""} ${className}`}
    >
      <HeartIcon className="h-[18px] w-[18px]" filled={active} />
    </button>
  );
}
