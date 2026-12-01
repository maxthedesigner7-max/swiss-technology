import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopView } from "@/components/shop/shop-view";
import { dictionaries } from "@/i18n/copy";
import { getVisibleCategories } from "@/lib/categories";
import { categoryDescriptionIn, categoryLabelIn } from "@/lib/category-list";
import { getAllActiveProducts } from "@/lib/queries";
import { alternatesFor, clipText } from "@/lib/seo";
import type { ShopSearchParams } from "@/lib/shop-filters";
import { formatAED } from "@/lib/format";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }>; searchParams: Promise<ShopSearchParams> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params;
  const categories = await getVisibleCategories();
  if (!categories.some((category) => category.key === key)) return { title: "Category not found" };
  const t = dictionaries["en"].shop;
  const name = categoryLabelIn(categories, key, "en");
  const available = (await getAllActiveProducts()).filter((product) => product.category === key && product.stock > 0);
  const from = available.length ? formatAED(Math.min(...available.map((product) => product.price))) : "";
  const customDescription = categoryDescriptionIn(categories, key, "en");
  const description = clipText(
    customDescription ??
      (available.length ? t.categoryIntro : t.categoryIntroEmpty)
        .replaceAll("{name}", name)
        .replace("{n}", String(available.length))
        .replace("{price}", from),
  );
  return {
    title: t.categoryTitle.replace("{name}", name),
    description,
    // Filtered views of this category (brand, price...) live on the shop page, so only this address is canonical.
    alternates: alternatesFor(`/category/${key}`, "en"),
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const { key } = await params;
  const categories = await getVisibleCategories();
  if (!categories.some((category) => category.key === key)) notFound();
  return <ShopView locale="en" params={{ ...(await searchParams), category: key }} categoryPage />;
}
