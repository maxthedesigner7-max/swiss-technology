import type { Metadata } from "next";
import { ForgotView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "استعادة كلمة المرور",
  robots: { index: false, follow: false },
};

export default function ArabicAccountForgotPage() {
  return <ForgotView locale="ar" />;
}
