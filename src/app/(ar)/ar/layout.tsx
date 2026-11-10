import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CopyProvider } from "@/i18n/provider";
import { getInStockUnits } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "آيفون وآيباد وأجهزة لابتوب مستعملة ومعتمدة | Swiss Technology",
    template: "%s | Swiss Technology",
  },
  description:
    "اشترِ أجهزة آيفون وآيباد ولابتوب مستعملة ومفحوصة الجودة في الإمارات. يتم فحص كل جهاز وتقييمه قبل عرضه.",
  alternates: {
    canonical: "/ar",
    languages: { en: "/", "ar-AE": "/ar" },
  },
};

export default async function ArabicLayout({ children }: { children: React.ReactNode }) {
  const inStock = await getInStockUnits();

  return (
    <CopyProvider locale="ar">
      <div dir="rtl" lang="ar" className="storefront flex min-h-screen flex-col">
        <SiteHeader inStock={inStock} />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </CopyProvider>
  );
}
