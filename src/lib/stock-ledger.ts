import type { Prisma, PrismaClient } from "@prisma/client";

export type Db = PrismaClient | Prisma.TransactionClient;

export const STOCK_MOVEMENT_TYPES = ["intake", "sale", "return", "release", "adjustment"] as const;
export type StockMovementType = (typeof STOCK_MOVEMENT_TYPES)[number];

export const STOCK_MOVEMENT_LABELS: Record<StockMovementType, string> = {
  intake: "Intake",
  sale: "Sale",
  return: "Return",
  release: "Released",
  adjustment: "Adjustment",
};

export const STOCK_MOVEMENT_STYLES: Record<string, string> = {
  intake: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  sale: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  return: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  release: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  adjustment: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200",
};

/** Writes one immutable ledger line. Always pass the surrounding transaction. */
export async function logStockMovement(
  db: Db,
  input: {
    productId?: string | null;
    productName: string;
    type: StockMovementType;
    qty: number;
    unitCost?: number;
    reference?: string | null;
    note?: string | null;
    actor?: { name: string; email: string } | null;
    unitId?: string | null;
    unitSerial?: string | null;
    createdAt?: Date;
  },
): Promise<void> {
  await db.stockMovement.create({
    data: {
      productId: input.productId ?? null,
      productName: input.productName,
      type: input.type,
      qty: Math.round(input.qty),
      unitCost: Math.max(0, Math.round(input.unitCost ?? 0)),
      reference: input.reference ?? null,
      note: input.note ?? null,
      actorName: input.actor?.name ?? null,
      actorEmail: input.actor?.email ?? null,
      unitId: input.unitId ?? null,
      unitSerial: input.unitSerial ?? null,
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    },
  });
}
