import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ADMIN_HIDDEN_HEADER } from "@/lib/admin-gate";

// Every admin page — the sign-in screen included — stays out of search results,
// even if a crawler reaches it despite robots.txt.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Set by the staff gate in src/proxy.ts for visitors who haven't been
  // through the secret entry address: show the storefront's 404 instead.
  if ((await headers()).get(ADMIN_HIDDEN_HEADER)) notFound();
  return children;
}
