/**
 * Maximum lengths for what customers type into the public forms (enquiries,
 * reservations, checkout). The server actions enforce them and the
 * inputs use them as `maxLength`, so the two always agree.
 */
export const FIELD_LIMITS = {
  name: 100,
  email: 254,
  phone: 30,
  subject: 150,
  message: 4000,
  emirate: 60,
  address: 300,
  notes: 1000,
} as const;

type FieldCheck = [label: string, value: string, max: number];

/** A message for the first field that is too long, or null when all fit. */
export function tooLongMessage(
  fields: FieldCheck[],
  format: (label: string, max: number) => string = (label, max) => `Please keep the ${label} under ${max} characters.`,
): string | null {
  const over = fields.find(([, value, max]) => value.length > max);
  return over ? format(over[0], over[2]) : null;
}
