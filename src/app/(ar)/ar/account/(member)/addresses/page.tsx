import type { Metadata } from "next";
import { AddressesView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "عناويني",
  robots: { index: false, follow: false },
};

export default function ArabicAccountAddressesPage() {
  return <AddressesView locale="ar" />;
}
