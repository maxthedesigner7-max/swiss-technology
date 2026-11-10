import type { Metadata } from "next";
import { HeartIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = {
  title: "Your wishlist",
  description: "The certified pre-owned devices you saved on this device.",
  robots: { index: false },
};

export default function WishlistPage() {
  return (
    <>
      <PageHero
        compact
        eyebrow="Saved for later"
        icon={HeartIcon}
        title="Your"
        accent="wishlist"
        subtitle={<>Saved on this device only — no account needed. Message us on WhatsApp to check availability.</>}
      />

      <WishlistView />
    </>
  );
}
