import type { Metadata } from "next";
import { AccountWishlistView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "قائمة أمنياتي",
  robots: { index: false, follow: false },
};

export default function ArabicAccountWishlistPage() {
  return <AccountWishlistView locale="ar" />;
}
