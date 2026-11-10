import type { Metadata } from "next";
import { ContactView } from "@/components/contact-view";
import { SITE } from "@/lib/site";
import { alternatesFor } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Message ${SITE.name} on WhatsApp, call us, or send an inquiry. Visit the store in ${SITE.city}.`,
  alternates: alternatesFor("/contact", "en"),
};

export default function ContactPage() {
  return <ContactView locale="en" />;
}
