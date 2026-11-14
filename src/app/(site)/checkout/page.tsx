import type { Metadata } from "next";
import { ShieldCheckIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { CheckoutForm } from "@/components/checkout-form";
import { redirect } from "next/navigation";
import { getCustomer, loginPath } from "@/lib/customer-auth";
import { getStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your order — your name, contact details and how you'd like to receive it.",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const [settings, customer] = await Promise.all([getStoreSettings(), getCustomer()]);
  // Shoppers sign in (or create an account) first; the cart waits in the browser.
  if (settings.requireAccount && !customer) redirect(loginPath("en", "/checkout"));
  const account = customer
    ? {
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        emirate: customer.emirate ?? "",
        address: customer.address ?? "",
      }
    : null;

  return (
    <>
      <PageHero
        compact
        eyebrow="Every order confirmed by phone"
        icon={ShieldCheckIcon}
        title="Secure"
        accent="checkout"
        subtitle={<>Tell us where to send your devices and how you&apos;d like to pay. We confirm every order by phone or WhatsApp before it ships.</>}
      />

      <CheckoutForm settings={settings} account={account} />
    </>
  );
}
