import "server-only";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { logStockMovement } from "@/lib/inventory";
import { detachDevicesFromLine } from "@/lib/units";

type Actor = { name: string; email: string };

export type OrderForStatusChange = {
  id: string;
  reference: string;
  status: string;
  holdsStock: boolean;
  discountId: string | null;
  discountReleased: boolean;
  items: {
    id: string;
    productId: string | null;
    name: string;
    qty: number;
    costPrice: number;
    product: { trackUnits: boolean } | null;
  }[];
};

/** What `applyOrderStatus` needs loaded with the order. */
export const ORDER_STATUS_INCLUDE = {
  items: { include: { product: { select: { trackUnits: true } } } },
} as const;

/**
 * Moves an order to a new status in one transaction. Cancelling releases the
 * stock (or devices) the order was holding and gives its coupon redemption
 * back. Used by staff (Admin → Orders) and by customers cancelling their own
 * unconfirmed order in My account.
 *
 * The change is claimed against the status that was read, so if someone else
 * (or a double click) changed it meanwhile nothing runs and this returns
 * false — stock and coupons can't be released twice. `guard` adds conditions
 * that must still hold (e.g. a customer cancel requires "nothing packed or paid").
 */
export async function applyOrderStatus(
  order: OrderForStatusChange,
  status: string,
  actor: Actor,
  guard: Prisma.OrderWhereInput = {},
): Promise<boolean> {
  const releaseDiscount = status === "cancelled" && Boolean(order.discountId) && !order.discountReleased;

  return prisma.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({
      where: { ...guard, id: order.id, status: order.status, holdsStock: order.holdsStock },
      data: {
        status,
        holdsStock: status === "cancelled" ? false : order.holdsStock,
        discountReleased: releaseDiscount ? true : order.discountReleased,
      },
    });
    if (claimed.count === 0) return false;

    // Cancelling an order releases the stock it was holding.
    if (status === "cancelled" && order.holdsStock) {
      for (const item of order.items) {
        if (!item.productId) continue;

        if (item.product?.trackUnits) {
          // The device goes back into the free pool for the next sale.
          await detachDevicesFromLine(tx, {
            product: { id: item.productId, name: item.name, costPrice: item.costPrice },
            orderItemId: item.id,
            qty: item.qty,
            type: "release",
            reference: order.reference,
            note: "Order cancelled — device released",
            actor,
          });
          continue;
        }

        await tx.product.updateMany({
          where: { id: item.productId },
          data: { stock: { increment: item.qty } },
        });
        await logStockMovement(tx, {
          productId: item.productId,
          productName: item.name,
          type: "release",
          qty: item.qty,
          unitCost: item.costPrice,
          reference: order.reference,
          note: "Order cancelled — stock released",
          actor,
        });
      }
    }

    // A cancelled order gives its coupon redemption back to the pool.
    if (releaseDiscount && order.discountId) {
      await tx.discount.updateMany({
        where: { id: order.discountId, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
    }
    return true;
  });
}
