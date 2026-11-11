import "server-only";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { logStockMovement } from "@/lib/stock-ledger";
import { PLACEHOLDER_SERIAL_PREFIX } from "@/lib/unit-meta";

/**
 * Per-device (unit) tracking for products that are flagged `trackUnits`.
 *
 * For a tracked product the device records are the source of truth: the
 * catalogue's stock count equals the number of devices on hand, and every
 * stock movement names the device it moved.
 *
 * A unit is a single physical device with its own serial, condition and cost.
 * Units are attached to an order line when the device is sold and returned to
 * the free pool when the order is cancelled, the line is removed or the device
 * comes back on a return.
 */

export {
  UNIT_STATUSES,
  UNIT_STATUS_LABELS,
  UNIT_STATUS_STYLES,
  unitStatusLabel,
  isPlaceholderSerial,
  displaySerial,
  PLACEHOLDER_SERIAL_PREFIX,
  PENDING_SERIAL_LABEL,
} from "@/lib/unit-meta";
export type { UnitStatus } from "@/lib/unit-meta";

/** Statuses that mean "the device is physically in the shop and sellable". */
export const STOCKED_UNIT_STATUSES: readonly string[] = ["in_stock", "returned"];

export function isPlaceholder(serial: string): boolean {
  return serial.startsWith(PLACEHOLDER_SERIAL_PREFIX);
}

export function placeholderSerial(): string {
  return `${PLACEHOLDER_SERIAL_PREFIX}${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

export type UnitInput = {
  id: string;
  serial: string;
  status: string;
  costPrice: number | null;
  stockedAt: Date;
};

/** Devices of a product that count towards the catalogue's stock. */
export async function stockedUnits(
  tx: Prisma.TransactionClient,
  productId: string,
): Promise<UnitInput[]> {
  return tx.productUnit.findMany({
    where: { productId, status: { in: [...STOCKED_UNIT_STATUSES] } },
    orderBy: { stockedAt: "asc" },
    select: { id: true, serial: true, status: true, costPrice: true, stockedAt: true },
  });
}

/** Keep `product.stock` equal to the number of devices on hand. */
export async function syncTrackedStock(
  tx: Prisma.TransactionClient,
  product: { id: string; name: string; stock: number },
): Promise<number> {
  const count = await tx.productUnit.count({
    where: { productId: product.id, status: { in: [...STOCKED_UNIT_STATUSES] } },
  });
  // Always written: the caller's copy of `stock` may already be out of date.
  await tx.product.update({ where: { id: product.id }, data: { stock: count } });
  return count;
}

/**
 * Attach up to `qty` free devices of a product to an order line.
 * Returns the devices that were attached.
 */
export async function assignUnits(
  tx: Prisma.TransactionClient,
  args: { productId: string; orderItemId: string; qty: number },
): Promise<UnitInput[]> {
  const wanted = Math.max(0, Math.floor(args.qty));
  if (wanted === 0) return [];

  const free = await tx.productUnit.findMany({
    where: {
      productId: args.productId,
      status: { in: [...STOCKED_UNIT_STATUSES] },
      orderItemId: null,
    },
    orderBy: { stockedAt: "asc" },
    select: { id: true, serial: true, status: true, costPrice: true, stockedAt: true },
    take: wanted,
  });

  if (free.length === 0) return [];

  // Claim only devices that are still free: another order may have taken one
  // between the read above and this write.
  const claimed = await tx.productUnit.updateMany({
    where: {
      id: { in: free.map((unit) => unit.id) },
      status: { in: [...STOCKED_UNIT_STATUSES] },
      orderItemId: null,
    },
    data: { status: "sold", orderItemId: args.orderItemId, soldAt: new Date() },
  });
  if (claimed.count === free.length) return free.map((unit) => ({ ...unit, status: "sold" }));

  return tx.productUnit.findMany({
    where: { id: { in: free.map((unit) => unit.id) }, orderItemId: args.orderItemId },
    select: { id: true, serial: true, status: true, costPrice: true, stockedAt: true },
  });
}

/** Send devices back to the free pool (cancelled order, removed line, return). */
export async function releaseUnits(
  tx: Prisma.TransactionClient,
  orderItemId: string,
  count = Number.MAX_SAFE_INTEGER,
  status: "in_stock" | "returned" = "in_stock",
): Promise<UnitInput[]> {
  const units = await tx.productUnit.findMany({
    where: { orderItemId, status: "sold" },
    orderBy: { soldAt: "desc" },
    select: { id: true, serial: true, status: true, costPrice: true, stockedAt: true },
    take: Math.max(1, count),
  });

  if (units.length === 0) return [];

  await tx.productUnit.updateMany({
    where: { id: { in: units.map((unit) => unit.id) } },
    data: { status, orderItemId: null, soldAt: null },
  });

  return units.map((unit) => ({ ...unit, status }));
}

/** Thrown when a sale needs stock that is no longer there. */
export class InsufficientStockError extends Error {
  constructor(readonly productName: string) {
    super(`Out of stock: ${productName}`);
  }
}

/**
 * Attach devices to an order line and record the sale: free devices are taken
 * from the pool, missing ones are created as placeholders, the catalogue count
 * drops and every device gets its own ledger line.
 */
export async function attachDevicesToLine(
  tx: Prisma.TransactionClient,
  input: {
    product: { id: string; name: string; costPrice: number };
    orderItemId: string;
    qty: number;
    reference: string;
    note?: string | null;
    actor?: { name: string; email: string } | null;
    /**
     * Online orders: refuse the sale unless the catalogue still has the stock.
     * Taking the count first also makes two shoppers after the last device
     * queue up, so only one of them gets it.
     */
    requireStock?: boolean;
  },
): Promise<UnitInput[]> {
  const qty = Math.max(0, Math.floor(input.qty));
  if (qty === 0) return [];

  if (input.requireStock) {
    const taken = await tx.product.updateMany({
      where: { id: input.product.id, stock: { gte: qty } },
      data: { stock: { decrement: qty } },
    });
    if (taken.count === 0) throw new InsufficientStockError(input.product.name);
  }

  const assigned = await assignUnits(tx, {
    productId: input.product.id,
    orderItemId: input.orderItemId,
    qty,
  });

  // A device sold without a record still needs one, flagged as "IMEI pending".
  const created: UnitInput[] = [];
  for (let index = assigned.length; index < qty; index += 1) {
    const serial = placeholderSerial();
    const unit = await tx.productUnit.create({
      data: {
        productId: input.product.id,
        serial,
        status: "sold",
        orderItemId: input.orderItemId,
        soldAt: new Date(),
        costPrice: input.product.costPrice > 0 ? input.product.costPrice : null,
        note: "IMEI not recorded yet",
      },
      select: { id: true, serial: true, status: true, costPrice: true, stockedAt: true },
    });
    created.push(unit);
  }

  const units = [...assigned, ...created];

  if (!input.requireStock) {
    await tx.product.update({
      where: { id: input.product.id },
      data: { stock: { decrement: qty } },
    });
  }

  for (const unit of units) {
    await logStockMovement(tx, {
      productId: input.product.id,
      productName: input.product.name,
      type: "sale",
      qty: -1,
      unitCost: unit.costPrice ?? input.product.costPrice,
      unitId: unit.id,
      unitSerial: unit.serial,
      reference: input.reference,
      note: input.note ?? null,
      actor: input.actor ?? null,
    });
  }

  return units;
}

/**
 * Take devices off an order line and record the movement: the devices go back
 * into the pool, the catalogue count rises and every device gets a ledger line.
 */
export async function detachDevicesFromLine(
  tx: Prisma.TransactionClient,
  input: {
    product: { id: string; name: string; costPrice: number };
    orderItemId: string;
    qty: number;
    type: "release" | "return";
    status?: "in_stock" | "returned";
    reference: string;
    note?: string | null;
    actor?: { name: string; email: string } | null;
  },
): Promise<UnitInput[]> {
  const released = await releaseUnits(
    tx,
    input.orderItemId,
    input.qty,
    input.status ?? "in_stock",
  );
  if (released.length === 0) return [];

  await tx.product.update({
    where: { id: input.product.id },
    data: { stock: { increment: released.length } },
  });

  for (const unit of released) {
    await logStockMovement(tx, {
      productId: input.product.id,
      productName: input.product.name,
      type: input.type,
      qty: 1,
      unitCost: unit.costPrice ?? input.product.costPrice,
      unitId: unit.id,
      unitSerial: unit.serial,
      reference: input.reference,
      note: input.note ?? null,
      actor: input.actor ?? null,
    });
  }

  return released;
}

/**
 * Create device records for newly received stock and write one intake ledger
 * line per device. Serials that were not captured get a placeholder which the
 * product editor flags until the real IMEI is typed in.
 */
export async function receiveUnits(
  tx: Prisma.TransactionClient,
  input: {
    product: { id: string; name: string; stock: number };
    qty: number;
    serials?: string[];
    unitCost: number;
    reference?: string | null;
    note?: string | null;
    actor?: { name: string; email: string } | null;
  },
): Promise<UnitInput[]> {
  const qty = Math.max(0, Math.round(input.qty));
  if (qty === 0) return [];

  const provided = (input.serials ?? [])
    .map((serial) => serial.trim())
    .filter(Boolean)
    .slice(0, qty);

  const created: UnitInput[] = [];

  for (let index = 0; index < qty; index += 1) {
    const serial = provided[index] ?? placeholderSerial();
    const unit = await tx.productUnit.create({
      data: {
        productId: input.product.id,
        serial,
        status: "in_stock",
        costPrice: input.unitCost > 0 ? input.unitCost : null,
        note: provided[index] ? null : "IMEI not recorded yet",
        stockedAt: new Date(),
      },
      select: { id: true, serial: true, status: true, costPrice: true, stockedAt: true },
    });
    created.push(unit);

    await logStockMovement(tx, {
      productId: input.product.id,
      productName: input.product.name,
      type: "intake",
      qty: 1,
      unitCost: input.unitCost,
      unitId: unit.id,
      unitSerial: unit.serial,
      reference: input.reference ?? null,
      note: input.note ?? (isPlaceholder(unit.serial) ? "Device received — IMEI pending" : null),
      actor: input.actor ?? null,
    });
  }

  return created;
}
