export const PURCHASE_ORDER_STATUSES = [
  "draft",
  "ordered",
  "partially-received",
  "received",
  "cancelled",
] as const;

export type PurchaseOrderStatus = (typeof PURCHASE_ORDER_STATUSES)[number];

export const OPEN_PURCHASE_ORDER_STATUSES: PurchaseOrderStatus[] = [
  "draft",
  "ordered",
  "partially-received",
];

export const PURCHASE_ORDER_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  draft: "Draft",
  ordered: "Ordered",
  "partially-received": "Part received",
  received: "Received",
  cancelled: "Cancelled",
};

export const PURCHASE_ORDER_STATUS_STYLES: Record<PurchaseOrderStatus, string> = {
  draft: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
  ordered: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  "partially-received": "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  received: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  cancelled: "bg-red-50 text-red-700 ring-1 ring-red-200",
};

export function purchaseOrderStatusLabel(status: string): string {
  return PURCHASE_ORDER_STATUS_LABELS[status as PurchaseOrderStatus] ?? status;
}

export function purchaseOrderStatusStyle(status: string): string {
  return PURCHASE_ORDER_STATUS_STYLES[status as PurchaseOrderStatus] ?? "bg-surface text-muted";
}

export function isOpenPurchaseOrder(status: string): boolean {
  return OPEN_PURCHASE_ORDER_STATUSES.includes(status as PurchaseOrderStatus);
}

type QtyLine = { qtyOrdered: number; qtyReceived: number };

export function orderedUnits(lines: QtyLine[]): number {
  return lines.reduce((sum, line) => sum + line.qtyOrdered, 0);
}

export function receivedUnits(lines: QtyLine[]): number {
  return lines.reduce((sum, line) => sum + Math.min(line.qtyReceived, line.qtyOrdered), 0);
}

export function remainingUnits(lines: QtyLine[]): number {
  return lines.reduce(
    (sum, line) => sum + Math.max(0, line.qtyOrdered - line.qtyReceived),
    0,
  );
}

export function purchaseOrderProgress(lines: QtyLine[]): number {
  const ordered = orderedUnits(lines);
  if (ordered === 0) return 0;
  return Math.min(100, Math.round((receivedUnits(lines) / ordered) * 100));
}
