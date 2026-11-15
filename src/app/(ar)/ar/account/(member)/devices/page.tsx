import type { Metadata } from "next";
import { DevicesView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "أجهزتي",
  robots: { index: false, follow: false },
};

export default function ArabicAccountDevicesPage() {
  return <DevicesView locale="ar" />;
}
