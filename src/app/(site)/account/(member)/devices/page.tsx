import type { Metadata } from "next";
import { DevicesView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My devices",
  robots: { index: false, follow: false },
};

export default function AccountDevicesPage() {
  return <DevicesView locale="en" />;
}
