import type { Metadata } from "next";
import { OverviewView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export default function AccountOverviewPage() {
  return <OverviewView locale="en" />;
}
