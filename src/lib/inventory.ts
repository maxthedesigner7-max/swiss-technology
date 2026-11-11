import type { Prisma } from "@prisma/client";
import { logStockMovement as writeMovement, type Db } from "@/lib/stock-ledger";
import { receiveUnits, syncTrackedStock } from "@/lib/units";

export {
  STOCK_MOVEMENT_LABELS,
  STOCK_MOVEMENT_STYLES,
  STOCK_MOVEMENT_TYPES,
  logStockMovement,
  type StockMovementType,
} from "@/lib/stock-ledger";
export { AGE_BUCKETS, ageBucketFor, daysOnHand } from "@/lib/ageing";

export type IntakeProduct = {
  id: string;
  name: string;
  stock: number;
  costPrice: number;
  status?: string | null;
  trackUnits?: boolean;
};

/**
 * Receives units into stock: increments the balance, blends the landed cost,
 * refreshes the batch date and writes the immutable intake ledger line.
 * Callers must pass the surrounding transaction.
 */
export async function applyIntake(
  db: Db,
  input: {
    product: IntakeProduct;
    qty: number;
    unitCost: number;
    reference?: string | null;
    note?: string | null;
    actor?: { name: string; email: string } | null;
    serials?: string[] | null;
  },
): Promise<{ newStock: number; blendedCost: number }> {
  const qty = Math.max(0, Math.round(input.qty));
  const unitCost = Math.max(0, Math.round(input.unitCost));
  const newStock = input.product.stock + qty;
  // Weighted average landed cost, so margin stays honest across batches.
  const blendedCost =
    unitCost > 0 && newStock > 0
      ? Math.round((input.product.stock * input.product.costPrice + qty * unitCost) / newStock)
      : input.product.costPrice;

  if (input.product.trackUnits) {
    // Tracked products count their devices, not a number typed in a box.
    await db.product.update({
      where: { id: input.product.id },
      data: {
        costPrice: blendedCost,
        stockedAt: new Date(),
        ...(input.product.status === "sold" ? { status: "active" } : {}),
      },
    });
    await receiveUnits(db as Prisma.TransactionClient, {
      product: input.product,
      qty,
      serials: input.serials ?? [],
      unitCost,
      reference: input.reference ?? null,
      note: input.note ?? null,
      actor: input.actor ?? null,
    });
    const count = await syncTrackedStock(db as Prisma.TransactionClient, input.product);
    return { newStock: count, blendedCost };
  }
  await db.product.update({
    where: { id: input.product.id },
    data: {
      // Added to whatever is there now: a sale may have landed since the
      // caller read the product.
      stock: { increment: qty },
      costPrice: blendedCost,
      stockedAt: new Date(),
      ...(input.product.status === "sold" ? { status: "active" } : {}),
    },
  });

  await writeMovement(db, {
    productId: input.product.id,
    productName: input.product.name,
    type: "intake",
    qty,
    unitCost,
    reference: input.reference ?? null,
    note: input.note ?? null,
    actor: input.actor ?? null,
  });

  return { newStock, blendedCost };
}

