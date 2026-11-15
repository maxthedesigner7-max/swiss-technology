import type { Metadata } from "next";
import { OrderDetailView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تفاصيل الطلب",
  robots: { index: false, follow: false },
};

export default function ArabicAccountOrderDetailPage({ params }: { params: Promise<{ reference: string }> }) {
  return <OrderDetailView locale="ar" params={params} />;
}
