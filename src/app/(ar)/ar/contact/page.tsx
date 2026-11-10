import type { Metadata } from "next";
import { ContactView } from "@/components/contact-view";

export const metadata: Metadata = {
  title: "اتصل بنا",
  description: "تواصل معنا عبر واتساب أو الهاتف أو البريد الإلكتروني.",
};

export default function ArabicContactPage() {
  return <ContactView locale="ar" />;
}
