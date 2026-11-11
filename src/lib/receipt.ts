import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { signingSecret } from "@/lib/auth";

/**
 * Private links to a customer's order page (receipt + live status).
 *
 * The link carries a key derived from the order reference and SESSION_SECRET,
 * so nobody can open someone else's order by guessing references. Changing
 * SESSION_SECRET invalidates old links; customers can still find their order
 * on the Track order page with their reference and mobile number.
 */

const KEY_LENGTH = 22; // base64url characters, ~131 bits

export function receiptKey(reference: string): string {
  return createHmac("sha256", signingSecret())
    .update(`order-receipt\n${reference}`)
    .digest("base64url")
    .slice(0, KEY_LENGTH);
}

export function receiptKeyMatches(reference: string, key: string | undefined | null): boolean {
  if (!key || key.length !== KEY_LENGTH) return false;
  const expected = Buffer.from(receiptKey(reference));
  const given = Buffer.from(key);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function receiptPath(reference: string, locale: "en" | "ar" = "en"): string {
  return `${locale === "ar" ? "/ar" : ""}/order/${encodeURIComponent(reference)}?key=${receiptKey(reference)}`;
}

/** The public address of the shop, for links that leave the site (email, WhatsApp). */
export function absoluteUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${path}`;
}
