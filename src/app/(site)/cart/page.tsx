import type { Metadata } from "next";
import { CartIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { CartView } from "@/components/cart-view";
import { getCustomer } from "@/lib/customer-auth";
import { getStoreSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the certified pre-owned devices in your cart before checkout.",
  robots: { index: false },
};

export default async function CartPage() {
  const [settings, customer] = await Promise.all([getStoreSettings(), getCustomer()]);
  // What the cart says about accounts follows Admin → Settings → "Require an
  // account", so it never promises a checkout without one when one is needed.
  const account = !settings.requireAccount
    ? { eyebrow: "No account needed", note: " No account needed." }
    : customer
      ? { eyebrow: "Ready to check out", note: "" }
      : { eyebrow: "Free account at checkout", note: " You'll sign in or create a free account to place your order." };

  return (
    <>
      <PageHero
        compact
        eyebrow={account.eyebrow}
        icon={CartIcon}
        title="Your"
        accent="cart"
        subtitle={<>Check your devices, adjust quantities, then continue to checkout.{account.note}</>}
      />

      <CartView settings={settings} />
    </>
  );
}
