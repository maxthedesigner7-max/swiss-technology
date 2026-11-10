import type { Metadata } from "next";
import { ShieldCheckIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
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
      <PageHero
        compact
        eyebrow="نؤكد كل طلب هاتفيًا"
        icon={ShieldCheckIcon}
        title="إتمام"
        accent="الطلب"
        subtitle={<>أخبرنا أين نرسل أجهزتك وكيف تفضّل الدفع. نؤكد كل طلب عبر الهاتف أو واتساب قبل الشحن.</>}
      />

      <CheckoutForm settings={settings} />
    </>
  );
}
