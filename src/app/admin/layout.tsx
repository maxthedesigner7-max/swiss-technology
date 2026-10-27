import type { Metadata } from "next";

// Every admin page — the sign-in screen included — stays out of search results,
// even if a crawler reaches it despite robots.txt.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
