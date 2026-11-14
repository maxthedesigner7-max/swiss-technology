import type { Metadata } from "next";
import { RegisterView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "إنشاء حساب",
  robots: { index: false, follow: false },
};

export default function ArabicAccountRegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <RegisterView locale="ar" searchParams={searchParams} />;
}
