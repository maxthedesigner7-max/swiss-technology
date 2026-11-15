import type { Metadata } from "next";
import { AddressesView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My addresses",
  robots: { index: false, follow: false },
};

export default function AccountAddressesPage() {
  return <AddressesView locale="en" />;
}
