import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono, Noto_Sans_Arabic, Nunito_Sans } from "next/font/google";
import "./globals.css";
import { LOCALE_HEADER } from "@/lib/locale-header";
import { SITE } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Storefront type: a rounded, friendly retail sans, with a matching Arabic
// face for the /ar pages. The admin panel keeps Geist.
const storeSans = Nunito_Sans({
  variable: "--font-store",
  subsets: ["latin"],
});

const storeArabic = Noto_Sans_Arabic({
  variable: "--font-store-ar",
  subsets: ["arabic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: `${SITE.name} — Certified pre-owned iPhones, iPads & laptops`,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  openGraph: {
    title: `${SITE.name} — Certified pre-owned devices`,
    description: SITE.description,
    type: "website",
    locale: "en_AE",
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Set by src/proxy.ts; the Arabic storefront's own wrapper also sets dir="rtl".
  const lang = (await headers()).get(LOCALE_HEADER) === "ar" ? "ar" : "en";
  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} ${storeSans.variable} ${storeArabic.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
