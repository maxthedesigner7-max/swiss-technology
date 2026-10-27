import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { getStoreSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the certified pre-owned devices in your cart before checkout.",
  robots: { index: false },
};

export default async function CartPage() {
  const settings = await getStoreSettings();

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Your cart</h1>
          <p className="mt-2 text-sm text-muted">
            Check your devices, adjust quantities, then continue to checkout. No account needed.
          </p>
        </div>
      </section>

      <CartView settings={settings} />
    </>
  );
}
