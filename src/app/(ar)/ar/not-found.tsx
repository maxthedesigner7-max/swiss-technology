import type { Metadata } from "next";
import { NotFoundContent } from "@/components/not-found-content";
import { ar } from "@/i18n/copy";

/** Its own tab title; Next.js adds noindex to every 404. */
export const metadata: Metadata = { title: ar.errors.notFoundTitle };

/** The Arabic shop's twin of src/app/(site)/not-found.tsx: the message only, inside the shop's own frame. */
export default function ArabicNotFound() {
  return <NotFoundContent locale="ar" />;
}
