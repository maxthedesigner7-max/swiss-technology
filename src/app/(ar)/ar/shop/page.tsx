import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { getVisibleCategories } from "@/lib/categories";
import { categoryHref } from "@/lib/category-list";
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
  const query = await searchParams;
  // An old "/shop?category=x" link, with nothing else chosen, goes to the category's own page.
  const only = Object.keys(query).length === 1 && typeof query.category === "string" ? query.category : null;
  if (only && (await getVisibleCategories()).some((category) => category.key === only)) {
    permanentRedirect(categoryHref("/ar", only));
  }
  return <ShopView locale="ar" params={query} />;
}
