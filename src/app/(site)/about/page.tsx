import type { Metadata } from "next";
import { AboutView } from "@/components/about-view";
import { StoreJsonLd } from "@/components/store-json-ld";
import { getInStockUnits } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "About us",
  description: `${SITE.name} sells certified pre-owned devices in ${SITE.city}, ${SITE.country} — honestly graded, with up to 6 months hardware & software warranty.`,
  alternates: alternatesFor("/about", "en"),
};

export default async function AboutPage() {
  const [{ deliveryEnabled }, inStock] = await Promise.all([
    getStoreSettings(),
    getInStockUnits().catch(() => 0),
  ]);
  return (
    <>
      <StoreJsonLd locale="en" />
      <AboutView locale="en" deliveryEnabled={deliveryEnabled} inStock={inStock} />
    </>
  );
}
