/**
 * Bulk-order requests arrive in the admin Messages inbox like any enquiry;
 * their subject starts with this prefix, which is how the inbox tags and
 * filters them.
 */
export const BULK_SUBJECT_PREFIX = "Bulk order";

export const BULK_LIMITS = {
  company: 120,
  products: 200,
  budget: 60,
  details: 2000,
  maxQuantity: 100_000,
} as const;

export function isBulkSubject(subject: string | null | undefined): boolean {
  return Boolean(subject?.startsWith(BULK_SUBJECT_PREFIX));
}
