import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = {
  title: "Your wishlist",
  description: "The certified pre-owned devices you saved on this device.",
  robots: { index: false },
};

export default function WishlistPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Your wishlist</h1>
          <p className="mt-2 text-sm text-muted">
            Saved on this device only — no account needed. Message us on WhatsApp to check availability.
          </p>
        </div>
      </section>

      <WishlistView />
    </>
  );
}
