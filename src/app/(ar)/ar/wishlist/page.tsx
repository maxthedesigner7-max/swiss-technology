import type { Metadata } from "next";
import { HeartIcon } from "@/components/icons";
import { PageHero } from "@/components/premium";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = {
  title: "قائمة الأمنيات",
  description: "الأجهزة التي حفظتها على هذا الجهاز.",
  robots: { index: false },
};

export default function ArabicWishlistPage() {
  return (
    <>
      <PageHero
        compact
        eyebrow="محفوظة لوقت لاحق"
        icon={HeartIcon}
        title="قائمة"
        accent="الأمنيات"
        subtitle={<>محفوظة على هذا الجهاز فقط — لا حاجة إلى حساب. راسلنا عبر واتساب للتحقق من التوفر.</>}
      />

      <WishlistView />
    </>
  );
}
