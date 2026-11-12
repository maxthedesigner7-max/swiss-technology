import type { Metadata } from "next";
import { HomeView } from "@/components/store/home-view";
import { alternatesFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: alternatesFor("/", "ar"),
};

export default function ArabicHomePage() {
  return <HomeView locale="ar" />;
}
