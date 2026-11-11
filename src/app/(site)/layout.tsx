import { CategoriesProvider } from "@/components/categories-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { VisitTracker } from "@/components/visit-tracker";
import { getVisibleCategories } from "@/lib/categories";
import { getInStockUnits } from "@/lib/queries";

// The header shows a live in-stock total, so don't freeze it at build time.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // If the database is briefly unreachable the frame still renders; the page shows the error.
  const [inStock, categories] = await Promise.all([getInStockUnits().catch(() => 0), getVisibleCategories()]);

  return (
    <CategoriesProvider categories={categories}>
      <div className="storefront flex min-h-full flex-1 flex-col">
        <SiteHeader inStock={inStock} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <VisitTracker />
      </div>
    </CategoriesProvider>
  );
}
