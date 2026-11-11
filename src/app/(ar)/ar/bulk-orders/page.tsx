import type { Metadata } from "next";
import { BulkOrdersView } from "@/components/bulk-orders-view";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "طلبات الجملة وعروض الأسعار للشركات",
  description: "تشتري أجهزة لابتوب أو كمبيوتر أو هواتف لمكتب أو مدرسة أو فريق؟ اطلب عرض سعر للجملة بأسعار الكميات وفاتورة ضريبية.",
  alternates: alternatesFor("/bulk-orders", "ar"),
};

export default async function ArabicBulkOrdersPage({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) {
  const { product } = await searchParams;
  return <BulkOrdersView locale="ar" defaultProducts={typeof product === "string" ? product.slice(0, 200) : ""} />;
}
