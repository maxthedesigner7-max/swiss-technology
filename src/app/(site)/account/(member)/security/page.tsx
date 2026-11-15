import type { Metadata } from "next";
import { SecurityView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign-in & security",
  robots: { index: false, follow: false },
};

export default function AccountSecurityPage() {
  return <SecurityView locale="en" />;
}
