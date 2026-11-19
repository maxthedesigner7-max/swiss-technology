import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { getVisibleCategories } from "@/lib/categories";
import { categoryHref } from "@/lib/category-list";
import { ShopView } from "@/components/shop/shop-view";
import type { ShopSearchParams } from "@/lib/shop-filters";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop certified pre-owned devices",
  description:
    "Browse inspected, graded pre-owned iPhones, Android phones, iPads, laptops, smartwatches and accessories in the UAE.",
  alternates: alternatesFor("/shop", "en"),
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  const query = await searchParams;
  // An old "/shop?category=x" link, with nothing else chosen, goes to the category's own page.
  const only = Object.keys(query).length === 1 && typeof query.category === "string" ? query.category : null;
  if (only && (await getVisibleCategories()).some((category) => category.key === only)) {
    permanentRedirect(categoryHref("", only));
  }
  return <ShopView locale="en" params={query} />;
}
