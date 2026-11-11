"use server";

import { redirect } from "next/navigation";
import { phoneKey } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { minutesFromSeconds, rateLimit, requestIp } from "@/lib/rate-limit";
import { receiptPath } from "@/lib/receipt";
import { messageLocale, storefrontMessages } from "@/lib/storefront-messages";

export type TrackState = { message: string; reference: string; phone: string } | null;

/**
 * The references a customer might mean: "swt-7k3qxp", "SWT 7K3QXP" and
 * "7K3QXP" all mean SWT-7K3QXP. Older orders have shorter codes (SWT-1042).
 */
function referenceCandidates(input: string): string[] {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const codes = [compact];
  if (compact.startsWith("SWT")) codes.push(compact.slice(3));
  return [...new Set(codes.filter((code) => /^[A-Z0-9]{3,12}$/.test(code)).map((code) => `SWT-${code}`))];
}

/**
 * Finds a customer's order by reference + the mobile number on it and sends
 * them to its private receipt page. Both must match, and lookups are throttled,
 * so references alone can't be used to browse other people's orders.
 */
export async function trackOrder(_prev: TrackState, formData: FormData): Promise<TrackState> {
  const locale = messageLocale(formData.get("locale"));
  const t = storefrontMessages(locale);
  const rawReference = String(formData.get("reference") ?? "").trim().slice(0, 40);
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 40);
  const fail = (message: string): TrackState => ({ message, reference: rawReference, phone });

  const candidates = referenceCandidates(rawReference);
  const key = phoneKey(phone);
  if (!rawReference || !phone) return fail(t.trackMissing);

  const ip = await requestIp();
  const limit = await rateLimit(`track:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) return fail(t.tooManyRequests(minutesFromSeconds(limit.retryAfterSeconds)));

  const orders =
    candidates.length > 0 && key.length >= 7
      ? await prisma.order.findMany({ where: { reference: { in: candidates } }, select: { reference: true, phone: true } })
      : [];
  const order = orders.find((entry) => phoneKey(entry.phone) === key);
  if (!order) return fail(t.trackNotFound);

  redirect(receiptPath(order.reference, locale));
}
