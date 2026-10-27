import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = {
  title: "قائمة الأمنيات",
  description: "الأجهزة التي حفظتها على هذا الجهاز.",
  robots: { index: false },
};

export default function ArabicWishlistPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">قائمة الأمنيات</h1>
          <p className="mt-2 text-sm text-muted">
            محفوظة على هذا الجهاز فقط — لا حاجة إلى حساب. راسلنا عبر واتساب للتحقق من التوفر.
          </p>
        </div>
      </section>

      <WishlistView />
    </>
  );
}
