import type { Metadata } from "next";
import { RegisterView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default function AccountRegisterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <RegisterView locale="en" searchParams={searchParams} />;
}
