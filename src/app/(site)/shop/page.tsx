import type { Metadata } from "next";
import { ShopView } from "@/components/shop/shop-view";
import type { ShopSearchParams } from "@/lib/shop-filters";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop certified pre-owned devices",
  description:
    "Browse inspected, graded pre-owned iPhones, Android phones, iPads, laptops, smartwatches and accessories in the UAE.",
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  return <ShopView locale="en" params={await searchParams} />;
}
