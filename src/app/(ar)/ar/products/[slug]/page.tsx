import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/store/product-detail-view";
import { ar } from "@/i18n/copy";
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
  if (!product) return { title: "الجهاز غير موجود" };
  const condition = (ar.conditions as Record<string, string>)[product.condition] ?? product.condition;
  const path = `/products/${product.slug}`;
  const description = product.descriptionAr || product.description || `${product.name} متوفر في ${SITE.name}.`;
  return {
    alternates: alternatesFor(path, "ar"),
    title: `${product.name} — ${condition}`,
    description,
    // The link preview a shared product shows: its photo, price and grade.
    openGraph: {
      type: "website",
      locale: "ar_AE",
      siteName: SITE.name,
      url: `/ar${path}`,
      title: `${product.name} — ${formatAED(product.price)}`,
      description: clipText(`${condition} · ${description}`),
      images: product.images[0]
        ? [{ url: shareImageUrl(product.images[0]), alt: product.name }]
        : [DEFAULT_SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ArabicProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  await countProductView(slug);

  return <ProductDetailView product={product} locale="ar" />;
}
