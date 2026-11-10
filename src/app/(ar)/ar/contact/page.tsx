import type { Metadata } from "next";
import { ContactView } from "@/components/contact-view";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "اتصل بنا",
  description: "تواصل معنا عبر واتساب أو الهاتف أو البريد الإلكتروني.",
  alternates: alternatesFor("/contact", "ar"),
};

export default function ArabicContactPage() {
  return <ContactView locale="ar" />;
}
