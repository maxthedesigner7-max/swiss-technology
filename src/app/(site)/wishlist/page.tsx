import type { Metadata } from "next";
import { HeartIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = {
  title: "Your wishlist",
  description: "The certified pre-owned devices you saved.",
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
        subtitle={<>Sign in to keep your wishlist on every device — or save here without an account. Message us on WhatsApp to check availability.</>}
      />

      <WishlistView />
    </>
  );
}
