import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";
import { en } from "@/i18n/copy";

/** Its own tab title; Next.js adds noindex to every 404. */
export const metadata: Metadata = { title: en.errors.notFoundTitle };

/**
 * Something inside the shop that isn't there (a removed listing, an order
 * link with the wrong key): just the message, since the shop's layout
 * already draws the header and footer. The root not-found.tsx, which brings
 * its own, is for addresses that match no page at all.
 */
export default function SiteNotFound() {
  return <NotFoundContent locale="en" />;
}
