import type { Metadata } from "next";
import { OverviewView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "حسابي",
  robots: { index: false, follow: false },
};

export default function ArabicAccountOverviewPage() {
  return <OverviewView locale="ar" />;
}
