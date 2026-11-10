import type { Metadata } from "next";
import { CartIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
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
      <PageHero
        compact
        eyebrow="No account needed"
        icon={CartIcon}
        title="Your"
        accent="cart"
        subtitle={<>Check your devices, adjust quantities, then continue to checkout. No account needed.</>}
      />

      <CartView settings={settings} />
    </>
  );
}
