import type { Metadata } from "next";
import { ResetView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "اختيار كلمة مرور جديدة",
  robots: { index: false, follow: false },
};

export default function ArabicAccountResetPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <ResetView locale="ar" searchParams={searchParams} />;
}
