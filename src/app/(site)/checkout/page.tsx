import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { getStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your order — your name, contact details and how you'd like to receive it.",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const settings = await getStoreSettings();

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Checkout</h1>
          <p className="mt-2 text-sm text-muted">
            Tell us where to send your devices and how you&apos;d like to pay. We confirm every order by
            phone or WhatsApp before it ships.
          </p>
        </div>
      </section>

      <CheckoutForm settings={settings} />
    </>
  );
}
