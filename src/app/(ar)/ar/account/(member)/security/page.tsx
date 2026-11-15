import type { Metadata } from "next";
import { SecurityView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تسجيل الدخول والأمان",
  robots: { index: false, follow: false },
};

export default function ArabicAccountSecurityPage() {
  return <SecurityView locale="ar" />;
}
