import type { Metadata } from "next";
import { CategoriesProvider } from "@/components/categories-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { VisitTracker } from "@/components/visit-tracker";
import { CopyProvider } from "@/i18n/provider";
import { getVisibleCategories } from "@/lib/categories";
import { getInStockUnits } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "آيفون وآيباد وأجهزة لابتوب مستعملة ومعتمدة | Swiss Technology",
    template: "%s | Swiss Technology",
  },
  description:
    "اشترِ أجهزة آيفون وآيباد ولابتوب مستعملة ومفحوصة الجودة في الإمارات. يتم فحص كل جهاز وتقييمه قبل عرضه.",
};

export default async function ArabicLayout({ children }: { children: React.ReactNode }) {
  // If the database is briefly unreachable the frame still renders; the page shows the error.
  const [inStock, categories] = await Promise.all([getInStockUnits().catch(() => 0), getVisibleCategories()]);

  return (
    <CopyProvider locale="ar">
      <CategoriesProvider categories={categories}>
      <div dir="rtl" lang="ar" className="storefront flex min-h-screen flex-col">
        <SiteHeader inStock={inStock} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <VisitTracker />
      </div>
      </CategoriesProvider>
    </CopyProvider>
  );
}
