import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { getStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إتمام الطلب",
  description: "أكمل طلبك — الاسم وبيانات التواصل وطريقة الاستلام.",
  robots: { index: false },
};

export default async function ArabicCheckoutPage() {
  const settings = await getStoreSettings();

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">إتمام الطلب</h1>
          <p className="mt-2 text-sm text-muted">
            أخبرنا أين نرسل أجهزتك وكيف تفضّل الدفع. نؤكد كل طلب عبر الهاتف أو واتساب قبل الشحن.
          </p>
        </div>
      </section>

      <CheckoutForm settings={settings} />
    </>
  );
}
