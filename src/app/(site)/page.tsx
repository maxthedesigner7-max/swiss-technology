import type { Metadata } from "next";
import { StoreJsonLd } from "@/components/store-json-ld";
import { HomeView } from "@/components/store/home-view";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: alternatesFor("/", "en"),
};

export default function HomePage() {
  return (
    <>
      <StoreJsonLd locale="en" />
      <HomeView locale="en" />
    </>
  );
}
