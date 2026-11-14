import type { Metadata } from "next";
import { ForgotView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
};

export default function AccountForgotPage() {
  return <ForgotView locale="en" />;
}
