/**
 * Client-safe unit (per-device) metadata. Kept separate from `src/lib/units.ts`
 * so admin UI components can import the labels without pulling in the server
 * only database helpers.
 */

export const UNIT_STATUSES = ["in_stock", "sold", "faulty", "returned"] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

export const UNIT_STATUS_LABELS: Record<string, string> = {
  in_stock: "In stock",
  sold: "Sold",
  faulty: "Faulty",
  returned: "Returned",
};

export const UNIT_STATUS_STYLES: Record<string, string> = {
  in_stock: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  sold: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  faulty: "bg-red-50 text-red-700 ring-1 ring-red-200",
  returned: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
};

export const UNIT_EDITABLE_STATUSES = ["in_stock", "faulty", "returned"] as const;

/** Placeholder serials stand in for a device whose IMEI has not been recorded. */
export const PLACEHOLDER_SERIAL_PREFIX = "PENDING-";

export const PENDING_SERIAL_LABEL = "Serial to be recorded";

export function unitStatusLabel(status: string): string {
  return UNIT_STATUS_LABELS[status] ?? status;
}

export function isPlaceholderSerial(serial: string | null | undefined): boolean {
  return Boolean(serial && serial.startsWith(PLACEHOLDER_SERIAL_PREFIX));
}

/** What we print on documents: never show a placeholder as if it were an IMEI. */
export function displaySerial(serial: string | null | undefined): string {
  if (!serial) return "—";
  return isPlaceholderSerial(serial) ? PENDING_SERIAL_LABEL : serial;
}
