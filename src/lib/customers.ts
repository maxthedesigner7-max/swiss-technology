import type { Prisma, PrismaClient } from "@prisma/client";

type Db = PrismaClient | Prisma.TransactionClient;

export type CustomerInput = {
  name: string;
  email: string;
  phone: string;
  emirate?: string | null;
  address?: string | null;
  marketingConsent?: boolean;
};

/**
 * Normalizes a phone number for matching: digits only, then strip the
 * international dialling prefix (00), the UAE country code (971) and any
 * leading zero, so "+971 52 299 2877", "00971 52 299 2877" and "0522992877"
 * all collapse to "522992877".
 */
export function phoneKey(phone: string): string {
  return phone
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(/^971/, "")
    .replace(/^0/, "");
}

/**
 * Finds or creates the customer behind an order and returns their id.
 * Matches on normalized phone first, then email. Guest profiles are
 * enriched with any newer details (name, address) but never erased; online
 * accounts are only linked, never edited.
 */
export async function linkCustomer(db: Db, input: CustomerInput): Promise<string | null> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const key = phoneKey(phone);

  if (!name) return null;
  if (!key && !email) return null;

  const or: Prisma.CustomerWhereInput[] = [];
  if (key) or.push({ phoneKey: key });
  if (email) or.push({ email });

  const existing = await db.customer.findFirst({
    where: { OR: or },
    orderBy: { createdAt: "asc" },
  });

  if (existing) {
    // An online account belongs to its owner: a guest checkout with the same
    // mobile number is linked to it for staff, but never edits its details
    // (otherwise anyone could change the account's email and reset its password).
    if (existing.passwordHash) return existing.id;
    await db.customer.update({
      where: { id: existing.id },
      data: {
        name: name || existing.name,
        email: email || existing.email,
        phone: phone || existing.phone,
        phoneKey: key || existing.phoneKey,
        emirate: input.emirate || existing.emirate,
        address: input.address || existing.address,
      },
    });
    return existing.id;
  }

  const created = await db.customer.create({
    data: {
      name,
      email,
      phone,
      phoneKey: key,
      emirate: input.emirate || null,
      address: input.address || null,
      marketingConsent: input.marketingConsent ?? false,
    },
  });
  return created.id;
}

/** Digits-only helper used for wa.me links (needs the country code). */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith("971")) return digits;
  if (digits.startsWith("0")) return `971${digits.slice(1)}`;
  return digits.length > 9 ? digits : `971${digits}`;
}
