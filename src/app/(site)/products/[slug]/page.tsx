import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/store/product-detail-view";
import { formatAED } from "@/lib/format";
import { countProductView } from "@/lib/product-views";
import { getProductBySlug } from "@/lib/queries";
import { SITE } from "@/lib/site";
import { alternatesFor, clipText, DEFAULT_SHARE_IMAGE, shareImageUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Device not found" };
  const path = `/products/${product.slug}`;
  const description = product.description || `${product.name} available at ${SITE.name}.`;
  return {
    alternates: alternatesFor(path, "en"),
    title: `${product.name} — ${product.condition}`,
    description,
    // The link preview a shared product shows: its photo, price and grade.
    openGraph: {
      type: "website",
      locale: "en_AE",
      siteName: SITE.name,
      url: path,
      title: `${product.name} — ${formatAED(product.price)}`,
      description: clipText(`${product.condition} · ${description}`),
      images: product.images[0]
        ? [{ url: shareImageUrl(product.images[0]), alt: product.name }]
        : [DEFAULT_SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  await countProductView(slug);

  return <ProductDetailView product={product} locale="en" />;
}
