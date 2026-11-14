import type { Metadata } from "next";
import { LoginView } from "@/components/account/views";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function AccountLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <LoginView locale="en" searchParams={searchParams} />;
}
