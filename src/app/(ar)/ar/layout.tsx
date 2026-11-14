import type { Metadata } from "next";
import { ViewTransition } from "react";
import { AccountProvider } from "@/components/account/account-provider";
import { CategoriesProvider } from "@/components/categories-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CartToast } from "@/components/store/cart-toast";
import { FloatingActions } from "@/components/store/floating-actions";
import { VisitTracker } from "@/components/visit-tracker";
import { CopyProvider } from "@/i18n/provider";
import { getVisibleCategories } from "@/lib/categories";
import { getCustomer } from "@/lib/customer-auth";
import { getAllActiveProducts } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { enabledPaymentOptions } from "@/lib/store-config";
import { buildMenu } from "@/lib/store-menu";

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
  const [products, categories, settings, customer] = await Promise.all([
    getAllActiveProducts().catch(() => []),
    getVisibleCategories(),
    getStoreSettings(),
    getCustomer(),
  ]);
  const account = customer ? { id: customer.id, firstName: customer.firstName } : null;
  const payments = enabledPaymentOptions(settings).map((option) => option.value);

  return (
    <CopyProvider locale="ar">
      <AccountProvider account={account}>
      <CategoriesProvider categories={categories}>
      <div dir="rtl" lang="ar" className="storefront flex min-h-screen flex-col">
        <SiteHeader menu={buildMenu(products, categories)} />
        {/* Page changes cross-fade under the fixed header (see "Page transitions" in globals.css). */}
        <ViewTransition default="page">
          <main className="flex-1">{children}</main>
        </ViewTransition>
        <SiteFooter payments={payments} />
        <FloatingActions />
        <CartToast />
        <VisitTracker />
      </div>
      </CategoriesProvider>
      </AccountProvider>
    </CopyProvider>
  );
}
