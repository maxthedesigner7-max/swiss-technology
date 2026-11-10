import type { Metadata } from "next";
import { ShopView } from "@/components/shop/shop-view";
import type { ShopSearchParams } from "@/lib/shop-filters";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تصفح جميع الأجهزة",
  description:
    "تصفح آيفون وهواتف أندرويد وآيباد وأجهزة لابتوب وساعات ذكية وإكسسوارات مستعملة ومفحوصة في الإمارات.",
  alternates: alternatesFor("/shop", "ar"),
};

export default async function ArabicShopPage({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  return <ShopView locale="ar" params={await searchParams} />;
}
