import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getInStockUnits } from "@/lib/queries";

// The header shows a live in-stock total, so don't freeze it at build time.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const inStock = await getInStockUnits();

  return (
    <div className="storefront flex min-h-full flex-1 flex-col">
      <SiteHeader inStock={inStock} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
