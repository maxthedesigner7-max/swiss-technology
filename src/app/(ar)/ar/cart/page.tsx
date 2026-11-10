import type { Metadata } from "next";
import { CartIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { CartView } from "@/components/cart-view";
import { getStoreSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "سلة التسوق",
  description: "راجع الأجهزة التي اخترتها قبل إتمام الطلب.",
  robots: { index: false },
};

export default async function ArabicCartPage() {
  const settings = await getStoreSettings();

  return (
    <>
      <PageHero
        compact
        eyebrow="بدون حساب"
        icon={CartIcon}
        title="سلة"
        accent="التسوق"
        subtitle={<>تحقق من أجهزتك، عدّل الكميات، ثم أكمل الطلب. لا حاجة إلى حساب.</>}
      />

      <CartView settings={settings} />
    </>
  );
}
