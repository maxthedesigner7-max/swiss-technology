import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/queries";

/**
 * Answers a missing or unpublished listing with a real 404 before the
 * loading skeleton starts streaming. See the English twin in
 * src/app/(site)/products/[slug]/layout.tsx.
 */
export default async function ArabicProductLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!(await getProductBySlug(slug))) notFound();
  return children;
}
