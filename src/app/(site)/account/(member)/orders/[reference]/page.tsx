import type { Metadata } from "next";
import { OrderDetailView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

export default function AccountOrderDetailPage({ params }: { params: Promise<{ reference: string }> }) {
  return <OrderDetailView locale="en" params={params} />;
}
