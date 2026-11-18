import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/queries";

/**
 * Answers a missing or unpublished listing with a real 404. The page's
 * loading skeleton (loading.tsx) starts streaming as soon as the page waits
 * for data, and once streaming starts the status is fixed at 200: a check in
 * the page itself came too late and gave search engines a "soft 404". This
 * layout sits outside that skeleton, so it decides before anything is sent.
 * The lookup is cached per request, so the page reuses it.
 */
export default async function ProductLayout({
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
