import type { Metadata } from "next";
import { CartIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { CartView } from "@/components/cart-view";
import { getCustomer } from "@/lib/customer-auth";
import { getStoreSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "سلة التسوق",
  description: "راجع الأجهزة التي اخترتها قبل إتمام الطلب.",
  robots: { index: false },
};

export default async function ArabicCartPage() {
  const [settings, customer] = await Promise.all([getStoreSettings(), getCustomer()]);
  // Follows Admin → Settings → "Require an account", like the English cart.
  const account = !settings.requireAccount
    ? { eyebrow: "بدون حساب", note: " لا حاجة إلى حساب." }
    : customer
      ? { eyebrow: "جاهز لإتمام الطلب", note: "" }
      : { eyebrow: "حساب مجاني عند الطلب", note: " ستسجّل الدخول أو تنشئ حسابًا مجانيًا لإتمام طلبك." };

  return (
    <>
      <PageHero
        compact
        eyebrow={account.eyebrow}
        icon={CartIcon}
        title="سلة"
        accent="التسوق"
        subtitle={<>تحقق من أجهزتك، عدّل الكميات، ثم أكمل الطلب.{account.note}</>}
      />

      <CartView settings={settings} />
    </>
  );
}
