import type { Metadata } from "next";
import { BulkOrdersView } from "@/components/bulk-orders-view";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Bulk orders & business quotes",
  description: "Buying laptops, PCs or phones for an office, school or team? Request a bulk quote with volume pricing and a VAT invoice.",
  alternates: alternatesFor("/bulk-orders", "en"),
};

export default async function BulkOrdersPage({ searchParams }: { searchParams: Promise<{ product?: string | string[] }> }) {
  const { product } = await searchParams;
  return <BulkOrdersView locale="en" defaultProducts={typeof product === "string" ? product.slice(0, 200) : ""} />;
}
