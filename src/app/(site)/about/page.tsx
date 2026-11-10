import type { Metadata } from "next";
import { AboutView } from "@/components/about-view";
import { getInStockUnits } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: `${SITE.name} sells certified pre-owned devices in ${SITE.city}, ${SITE.country} — honestly graded, with up to 6 months hardware & software warranty.`,
};

export default async function AboutPage() {
  const [{ deliveryEnabled }, inStock] = await Promise.all([
    getStoreSettings(),
    getInStockUnits().catch(() => 0),
  ]);
  return <AboutView locale="en" deliveryEnabled={deliveryEnabled} inStock={inStock} />;
}
