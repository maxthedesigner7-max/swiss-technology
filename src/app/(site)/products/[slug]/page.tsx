import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/store/product-detail-view";
import { countProductView } from "@/lib/product-views";
import { getProductBySlug } from "@/lib/queries";
import { SITE } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Device not found" };
  return {
    alternates: alternatesFor(`/products/${product.slug}`, "en"),
    title: `${product.name} — ${product.condition}`,
    description: product.description || `${product.name} available at ${SITE.name}.`,
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  await countProductView(slug);

  return <ProductDetailView product={product} locale="en" />;
}
