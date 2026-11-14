import type { Metadata } from "next";
import { AccountWishlistView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My wishlist",
  robots: { index: false, follow: false },
};

export default function AccountWishlistPage() {
  return <AccountWishlistView locale="en" />;
}
