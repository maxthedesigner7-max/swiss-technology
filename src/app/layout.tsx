import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono, Nunito_Sans } from "next/font/google";
import "./globals.css";
import { LOCALE_HEADER } from "@/lib/locale-header";
import { DEFAULT_SHARE_IMAGE } from "@/lib/seo";
import { SITE } from "@/lib/site";

// A font file is only downloaded where text uses it; `preload: false` also
// keeps it from being fetched up front on pages that don't. Geist is the
// admin panel's face; the mono face only shows in order and serial numbers.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// Storefront type: a rounded, friendly retail sans. Its Arabic partner is
// declared in the Arabic layout, so English pages don't download it.
const storeSans = Nunito_Sans({
  variable: "--font-store",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: `${SITE.name} — Certified pre-owned iPhones, iPads & laptops`,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  // Link previews (WhatsApp, Instagram, Facebook). Pages that set their own
  // openGraph replace this whole object, so they repeat siteName and images.
  openGraph: {
    title: `${SITE.name} — Certified pre-owned devices`,
    description: SITE.description,
    type: "website",
    locale: "en_AE",
    siteName: SITE.name,
    images: [DEFAULT_SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
  manifest: "/site.webmanifest",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Set by src/proxy.ts; the Arabic storefront's own wrapper also sets dir="rtl".
  const lang = (await headers()).get(LOCALE_HEADER) === "ar" ? "ar" : "en";
  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} ${storeSans.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
