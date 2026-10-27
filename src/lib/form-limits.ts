/**
 * Maximum lengths for what customers type into the public forms (enquiries,
 * trade-ins, reservations, checkout). The server actions enforce them and the
 * inputs use them as `maxLength`, so the two always agree.
 */
export const FIELD_LIMITS = {
  name: 100,
  email: 254,
  phone: 30,
  subject: 150,
  message: 4000,
  device: 150,
  condition: 60,
  emirate: 60,
  address: 300,
  notes: 1000,
} as const;

type FieldCheck = [label: string, value: string, max: number];

/** A message for the first field that is too long, or null when all fit. */
export function tooLongMessage(fields: FieldCheck[]): string | null {
  const over = fields.find(([, value, max]) => value.length > max);
  return over ? `Please keep the ${over[0]} under ${over[2]} characters.` : null;
}
