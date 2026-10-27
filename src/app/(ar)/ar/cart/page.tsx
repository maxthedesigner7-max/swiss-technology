import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = {
  title: "سلة التسوق",
  description: "راجع الأجهزة التي اخترتها قبل إتمام الطلب.",
  robots: { index: false },
};

export default function ArabicCartPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">سلة التسوق</h1>
          <p className="mt-2 text-sm text-muted">
            تحقق من أجهزتك، عدّل الكميات، ثم أكمل الطلب. لا حاجة إلى حساب.
          </p>
        </div>
      </section>

      <CartView />
    </>
  );
}
