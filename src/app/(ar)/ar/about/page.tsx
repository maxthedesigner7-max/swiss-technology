import type { Metadata } from "next";
import { AboutView } from "@/components/about-view";
import { StoreJsonLd } from "@/components/store-json-ld";
import { getInStockUnits } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "من نحن",
  description: "متجر الشارقة المتخصص في بيع أجهزة آيفون وآيباد ولابتوب مستعملة ومفحوصة الجودة، مع ضمان حتى 6 أشهر على الأجهزة والبرمجيات.",
  alternates: alternatesFor("/about", "ar"),
};

export default async function ArabicAboutPage() {
  const [{ deliveryEnabled }, inStock] = await Promise.all([
    getStoreSettings(),
    getInStockUnits().catch(() => 0),
  ]);
  return (
    <>
      <StoreJsonLd locale="ar" />
      <AboutView locale="ar" deliveryEnabled={deliveryEnabled} inStock={inStock} />
    </>
  );
}
