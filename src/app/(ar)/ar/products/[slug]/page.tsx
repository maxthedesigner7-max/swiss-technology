import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/store/product-detail-view";
import { ar } from "@/i18n/copy";
import { countProductView } from "@/lib/product-views";
import { getProductBySlug } from "@/lib/queries";
import { SITE } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "الجهاز غير موجود" };
  const condition = (ar.conditions as Record<string, string>)[product.condition] ?? product.condition;
  return {
    alternates: alternatesFor(`/products/${product.slug}`, "ar"),
    title: `${product.name} — ${condition}`,
    description: product.descriptionAr || product.description || `${product.name} متوفر في ${SITE.name}.`,
  };
}

export default async function ArabicProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  await countProductView(slug);

  return <ProductDetailView product={product} locale="ar" />;
}
