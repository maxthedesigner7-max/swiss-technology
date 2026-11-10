"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { discountAmountForSnapshot } from "@/lib/discounts";
import { logStockMovement } from "@/lib/inventory";
import { attachDevicesToLine, detachDevicesFromLine } from "@/lib/units";
import {
  FULFILMENT_STATUSES,
  fulfilmentStatusLabel,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  paymentStatusLabel,
  RETURN_REASONS,
  RETURN_STATUSES,
} from "@/lib/site";

export type OrderEditState = { ok: true } | { error: string } | null;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function num(formData: FormData, key: string): number | null {
  const raw = str(formData, key);
  if (!raw) return null;
  const value = Number(raw.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(value) ? Math.round(value) : null;
}

function revalidateStorefront() {
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/inventory");
}

class OutOfStockError extends Error {
  constructor(readonly productName: string) {
    super(`Not enough stock for ${productName}.`);
  }
}

/* ---------------------------------------------------------------- *
 * Order status (overall) + stock holding
 * ---------------------------------------------------------------- */

export async function updateOrderStatus(formData: FormData): Promise<void> {
  const actor = await requirePermission("orders");
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!id || !ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])) return;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { product: { select: { trackUnits: true } } } } },
  });
  // Cancelling released the order's stock, so a cancelled order stays cancelled:
  // re-opening it would sell devices it no longer holds. Place a new order instead.
  if (!order || order.status === status || order.status === "cancelled") return;

  const releaseDiscount = status === "cancelled" && Boolean(order.discountId) && !order.discountReleased;

  const changed = await prisma.$transaction(async (tx) => {
    // Claim the change first, against the status we read. If someone else
    // (or a double-click) changed it meanwhile, nothing below runs, so the
    // stock and coupon can't be released twice.
    const claimed = await tx.order.updateMany({
      where: { id, status: order.status, holdsStock: order.holdsStock },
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
  if (!changed) return;

  await logActivity({
    actor,
    action: "order.status",
    entityType: "order",
    entityId: id,
    orderId: id,
    summary: `Status changed from ${order.status} to ${status}`,
  });

  revalidateStorefront();
  revalidatePath(`/admin/orders/${id}`);
}

/* ---------------------------------------------------------------- *
 * Payment (COD, bank transfer, refunds)
 * ---------------------------------------------------------------- */

export async function updatePaymentStatus(formData: FormData): Promise<void> {
  const actor = await requirePermission("orders");
  const id = str(formData, "id");
  const paymentStatus = str(formData, "paymentStatus");
  if (!id || !PAYMENT_STATUSES.includes(paymentStatus as (typeof PAYMENT_STATUSES)[number])) return;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return;

  // The reference field is only present in the reference form, so an empty
  // value there clears it while the status dropdown leaves it untouched.
  const paymentReference = formData.has("paymentReference")
    ? str(formData, "paymentReference") || null
    : order.paymentReference;

  if (order.paymentStatus === paymentStatus && paymentReference === order.paymentReference) return;

  await prisma.order.update({
    where: { id },
    data: {
      paymentStatus,
      paymentReference,
      paidAt: paymentStatus === "paid" ? (order.paidAt ?? new Date()) : null,
      // Marking the whole order refunded keeps the refunded amount consistent.
      refundedAmount: paymentStatus === "refunded" ? order.total : paymentStatus === "unpaid" || paymentStatus === "cod-pending" ? 0 : order.refundedAmount,
    },
  });

  await logActivity({
    actor,
    action: "order.payment",
    entityType: "order",
    entityId: id,
    orderId: id,
    summary:
      order.paymentStatus === paymentStatus
        ? `Payment reference ${paymentReference ?? "cleared"}`
        : `Payment ${paymentStatusLabel(order.paymentStatus)} → ${paymentStatusLabel(paymentStatus)}${paymentReference ? ` (${paymentReference})` : ""}`,
  });

  revalidateStorefront();
  revalidatePath(`/admin/orders/${id}`);
}

/* ---------------------------------------------------------------- *
 * Fulfilment + tracking
 * ---------------------------------------------------------------- */

export async function updateFulfilment(formData: FormData): Promise<void> {
  const actor = await requirePermission("orders");
  const id = str(formData, "id");
  const fulfilmentStatus = str(formData, "fulfilmentStatus");
  if (!id || !FULFILMENT_STATUSES.includes(fulfilmentStatus as (typeof FULFILMENT_STATUSES)[number])) return;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return;

  const carrier = str(formData, "carrier") || order.carrier;
  const trackingNumber = str(formData, "trackingNumber") || order.trackingNumber;
  const done = fulfilmentStatus === "delivered" || fulfilmentStatus === "collected";

  await prisma.order.update({
    where: { id },
    data: {
      fulfilmentStatus,
      carrier,
      trackingNumber,
      deliveredAt: done ? (order.deliveredAt ?? new Date()) : null,
    },
  });

  const detail = [carrier, trackingNumber].filter(Boolean).join(" · ");
  await logActivity({
    actor,
    action: "order.fulfilment",
    entityType: "order",
    entityId: id,
    orderId: id,
    summary: `Fulfilment ${fulfilmentStatusLabel(order.fulfilmentStatus)} → ${fulfilmentStatusLabel(fulfilmentStatus)}${detail ? ` (${detail})` : ""}`,
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
}

/* ---------------------------------------------------------------- *
 * Internal notes → activity timeline
 * ---------------------------------------------------------------- */

export async function addOrderNote(formData: FormData): Promise<void> {
  const actor = await requirePermission("orders");
  const id = str(formData, "id");
  const note = str(formData, "note").slice(0, 500);
  if (!id || !note) return;

  await logActivity({
    actor,
    action: "order.note",
    entityType: "order",
    entityId: id,
    orderId: id,
    summary: note,
  });

  revalidatePath(`/admin/orders/${id}`);
}

/* ---------------------------------------------------------------- *
 * Editing order items / delivery fee
 * ---------------------------------------------------------------- */

type IncomingItem = { orderItemId?: string; productId?: string; qty: number };

export async function editOrder(_prev: OrderEditState, formData: FormData): Promise<OrderEditState> {
  const actor = await requirePermission("orders");
  const id = str(formData, "id");
  if (!id) return { error: "Missing order id." };

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: { select: { id: true, name: true, slug: true, trackUnits: true } },
          units: { select: { id: true, serial: true, status: true } },
        },
      },
    },
  });
  if (!order) return { error: "Order not found." };
  if (order.status === "cancelled") {
    return { error: "Cancelled orders can't be edited — place a new order instead." };
  }

  let incoming: IncomingItem[];
  try {
    const parsed = JSON.parse(str(formData, "items"));
    if (!Array.isArray(parsed)) throw new Error("bad payload");
    incoming = parsed
      .map((row) => ({
        orderItemId: typeof row?.orderItemId === "string" ? row.orderItemId : undefined,
        productId: typeof row?.productId === "string" ? row.productId : undefined,
        qty: Math.floor(Number(row?.qty)),
      }))
      .filter((row) => Number.isFinite(row.qty) && row.qty > 0 && (row.orderItemId || row.productId));
  } catch {
    return { error: "Could not read the item list." };
  }

  const deliveryFee = Math.max(0, num(formData, "deliveryFee") ?? order.deliveryFee);
  const newProductIds = incoming.filter((row) => !row.orderItemId && row.productId).map((row) => row.productId!);
  const products = newProductIds.length
    ? await prisma.product.findMany({ where: { id: { in: newProductIds } } })
    : [];
  const productById = new Map(products.map((product) => [product.id, product]));

  const changes: string[] = [];

  try {
    await prisma.$transaction(async (tx) => {
      // The stock changes below are worked out from the order as it was read
      // above. If it has changed since (another edit, a cancellation, a
      // double-click), stop rather than adjust stock twice.
      const fresh = await tx.order.updateMany({
        where: { id, updatedAt: order.updatedAt, status: { not: "cancelled" } },
        data: { updatedAt: new Date() },
      });
      if (fresh.count === 0) {
        throw new Error("This order was just changed by someone else. Reload the page and try again.");
      }

      const desiredIds = new Set(incoming.filter((row) => row.orderItemId).map((row) => row.orderItemId!));

      // Lines the admin removed.
      for (const item of order.items) {
        if (desiredIds.has(item.id)) continue;
        if (order.holdsStock && item.productId) {
          if (item.product?.trackUnits) {
            await detachDevicesFromLine(tx, {
              product: { id: item.productId, name: item.name, costPrice: item.costPrice },
              orderItemId: item.id,
              qty: item.qty,
              type: "release",
              reference: order.reference,
              note: "Line removed from order",
              actor,
            });
          } else {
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
              note: "Line removed from order",
              actor,
            });
          }
        }
        await tx.orderItem.delete({ where: { id: item.id } });
        changes.push(`removed ${item.name} ×${item.qty}`);
      }

      let subtotal = 0;

      for (const row of incoming) {
        if (row.orderItemId) {
          const item = order.items.find((entry) => entry.id === row.orderItemId);
          if (!item) continue;
          const delta = row.qty - item.qty;

          if (delta !== 0 && order.holdsStock && item.productId) {
            if (delta > 0) {
              if (item.product?.trackUnits) {
                await attachDevicesToLine(tx, {
                  product: { id: item.productId, name: item.name, costPrice: item.costPrice },
                  orderItemId: item.id,
                  qty: delta,
                  reference: order.reference,
                  note: "Quantity increased on existing order",
                  actor,
                });
              } else {
                const updated = await tx.product.updateMany({
                  where: { id: item.productId, stock: { gte: delta } },
                  data: { stock: { decrement: delta } },
                });
                if (updated.count === 0) throw new OutOfStockError(item.name);
                await logStockMovement(tx, {
                  productId: item.productId,
                  productName: item.name,
                  type: "sale",
                  qty: -delta,
                  unitCost: item.costPrice,
                  reference: order.reference,
                  note: "Quantity increased on existing order",
                  actor,
                });
              }
            } else if (item.product?.trackUnits) {
              await detachDevicesFromLine(tx, {
                product: { id: item.productId, name: item.name, costPrice: item.costPrice },
                orderItemId: item.id,
                qty: -delta,
                type: "release",
                reference: order.reference,
                note: "Quantity reduced on existing order",
                actor,
              });
            } else {
              await tx.product.updateMany({
                where: { id: item.productId },
                data: { stock: { increment: -delta } },
              });
              await logStockMovement(tx, {
                productId: item.productId,
                productName: item.name,
                type: "release",
                qty: -delta,
                unitCost: item.costPrice,
                reference: order.reference,
                note: "Quantity reduced on existing order",
                actor,
              });
            }
          }

          if (delta !== 0) changes.push(`changed ${item.name} to ×${row.qty}`);
          await tx.orderItem.update({ where: { id: item.id }, data: { qty: row.qty } });
          subtotal += item.price * row.qty;
          continue;
        }

        const product = row.productId ? productById.get(row.productId) : undefined;
        if (!product) throw new Error("A device you picked is no longer available.");

        if (order.holdsStock) {
          if (product.trackUnits) {
            const item = await tx.orderItem.create({
              data: {
                orderId: id,
                productId: product.id,
                name: product.name,
                price: product.price,
                costPrice: product.costPrice,
                qty: row.qty,
              },
            });
            await attachDevicesToLine(tx, {
              product: { id: product.id, name: product.name, costPrice: product.costPrice },
              orderItemId: item.id,
              qty: row.qty,
              reference: order.reference,
              note: "Line added to existing order",
              actor,
            });
          } else {
            const updated = await tx.product.updateMany({
              where: { id: product.id, stock: { gte: row.qty } },
              data: { stock: { decrement: row.qty } },
            });
            if (updated.count === 0) throw new OutOfStockError(product.name);
            await logStockMovement(tx, {
              productId: product.id,
              productName: product.name,
              type: "sale",
              qty: -row.qty,
              unitCost: product.costPrice,
              reference: order.reference,
              note: "Line added to existing order",
              actor,
            });
          }
        } else {
          await tx.orderItem.create({
            data: {
              orderId: id,
              productId: product.id,
              name: product.name,
              price: product.price,
              costPrice: product.costPrice,
              qty: row.qty,
            },
          });
        }
        changes.push(`added ${product.name} ×${row.qty}`);
        subtotal += product.price * row.qty;
      }

      if (deliveryFee !== order.deliveryFee) {
        changes.push(`delivery fee ${order.deliveryFee} → ${deliveryFee}`);
      }

      const discountAmount = discountAmountForSnapshot(
        order.discountType,
        order.discountValue,
        subtotal,
        deliveryFee,
      );

      await tx.order.update({
        where: { id },
        data: {
          subtotal,
          deliveryFee,
          discountAmount,
          total: Math.max(0, subtotal + deliveryFee - discountAmount),
        },
      });
    });
  } catch (error) {
    if (error instanceof OutOfStockError) return { error: error.message };
    if (error instanceof Error) return { error: error.message };
    return { error: "Could not save the order." };
  }

  await logActivity({
    actor,
    action: "order.edited",
    entityType: "order",
    entityId: id,
    orderId: id,
    summary: changes.length ? changes.join(", ") : "No changes",
    meta: { changes },
  });

  revalidateStorefront();
  revalidatePath(`/admin/orders/${id}`);
  return { ok: true };
}

/* ---------------------------------------------------------------- *
 * Returns & refunds
 * ---------------------------------------------------------------- */

export async function createReturn(formData: FormData): Promise<void> {
  const actor = await requirePermission("orders");
  const orderId = str(formData, "orderId");
  if (!orderId) return;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      returns: { where: { status: { not: "rejected" } }, include: { items: true } },
    },
  });
  if (!order) return;

  // A line can't be returned more times than it was bought, across all returns.
  const alreadyReturned = new Map<string, number>();
  for (const entry of order.returns) {
    for (const line of entry.items) {
      alreadyReturned.set(line.orderItemId, (alreadyReturned.get(line.orderItemId) ?? 0) + line.qty);
    }
  }

  const picks = order.items
    .map((item) => {
      const qty = Math.floor(Number(formData.get(`qty-${item.id}`) ?? 0));
      const returnable = Math.max(0, item.qty - (alreadyReturned.get(item.id) ?? 0));
      return { item, qty: Number.isFinite(qty) ? Math.min(Math.max(0, qty), returnable) : 0 };
    })
    .filter((pick) => pick.qty > 0);

  if (!picks.length) return;

  const rawReason = str(formData, "reason");
  const reason = RETURN_REASONS.includes(rawReason as (typeof RETURN_REASONS)[number]) ? rawReason : "Other";
  const notes = str(formData, "notes") || null;
  const refundAmount = Math.max(
    0,
    num(formData, "refundAmount") ?? picks.reduce((sum, pick) => sum + pick.item.price * pick.qty, 0),
  );

  const created = await prisma.orderReturn.create({
    data: {
      orderId,
      reason,
      notes,
      refundAmount,
      items: {
        create: picks.map((pick) => ({
          orderItemId: pick.item.id,
          productId: pick.item.productId,
          name: pick.item.name,
          price: pick.item.price,
          qty: pick.qty,
        })),
      },
    },
  });

  await logActivity({
    actor,
    action: "return.created",
    entityType: "order",
    entityId: orderId,
    orderId,
    summary: `Return requested — ${picks.map((pick) => `${pick.item.name} ×${pick.qty}`).join(", ")} (${reason})`,
    meta: { returnId: created.id },
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
}

export async function updateReturnStatus(formData: FormData): Promise<void> {
  const actor = await requirePermission("orders");
  const returnId = str(formData, "returnId");
  const status = str(formData, "status");
  if (!returnId || !RETURN_STATUSES.includes(status as (typeof RETURN_STATUSES)[number])) return;

  const orderReturn = await prisma.orderReturn.findUnique({
    where: { id: returnId },
    include: {
      items: true,
      order: {
        include: {
          items: { include: { product: { select: { trackUnits: true } } } },
        },
      },
    },
  });
  if (!orderReturn) return;

  const orderId = orderReturn.orderId;

  // Each step claims the return with a conditional update inside its
  // transaction, so a double click or a second tab can't apply it twice.
  if (status === "received") {
    const claimed = await prisma.$transaction(async (tx) => {
      const claim = await tx.orderReturn.updateMany({
        where: { id: returnId, status: "requested" },
        data: { status, resolvedAt: new Date() },
      });
      if (claim.count === 0) return false;

      for (const item of orderReturn.items) {
        if (item.restocked) continue;
        const orderLine = orderReturn.order.items.find((line) => line.id === item.orderItemId);
        const tracked = orderLine?.product?.trackUnits ?? false;

        if (item.productId && orderReturn.order.holdsStock) {
          const costPrice = orderLine?.costPrice ?? 0;

          if (tracked) {
            // The device comes back into the pool, flagged as returned.
            await detachDevicesFromLine(tx, {
              product: { id: item.productId, name: item.name, costPrice },
              orderItemId: item.orderItemId,
              qty: item.qty,
              type: "return",
              status: "returned",
              reference: orderReturn.order.reference,
              note: `Return received — ${orderReturn.reason}`,
              actor,
            });
          } else {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { increment: item.qty } },
            });
            await logStockMovement(tx, {
              productId: item.productId,
              productName: item.name,
              type: "return",
              qty: item.qty,
              unitCost: costPrice,
              reference: orderReturn.order.reference,
              note: `Return received — ${orderReturn.reason}`,
              actor,
            });
          }
        }
        await tx.orderReturnItem.update({ where: { id: item.id }, data: { restocked: true } });
      }
      return true;
    });
    if (!claimed) return;

    await logActivity({
      actor,
      action: "return.received",
      entityType: "order",
      entityId: orderId,
      orderId,
      summary: `Return received back${orderReturn.order.holdsStock ? " and restocked" : ""} — ${orderReturn.items
        .map((item) => `${item.name} ×${item.qty}`)
        .join(", ")}`,
    });
  } else if (status === "refunded") {
    const amount = Math.max(0, num(formData, "refundAmount") ?? orderReturn.refundAmount);

    const paymentStatus = await prisma.$transaction(async (tx) => {
      const claim = await tx.orderReturn.updateMany({
        where: { id: returnId, status: { in: ["requested", "received"] } },
        data: { status, refundAmount: amount, resolvedAt: new Date() },
      });
      if (claim.count === 0) return null;

      // Read the order inside the transaction so concurrent refunds add up.
      const order = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        select: { total: true, refundedAmount: true, paymentStatus: true },
      });
      const refundedTotal = Math.min(order.total, order.refundedAmount + amount);
      const nextStatus =
        refundedTotal >= order.total ? "refunded" : refundedTotal > 0 ? "partially-refunded" : order.paymentStatus;
      await tx.order.update({
        where: { id: orderId },
        data: { refundedAmount: refundedTotal, paymentStatus: nextStatus },
      });
      return nextStatus;
    });
    if (!paymentStatus) return;

    await logActivity({
      actor,
      action: "return.refunded",
      entityType: "order",
      entityId: orderId,
      orderId,
      summary: `Refund of AED ${amount.toLocaleString("en-AE")} issued (${paymentStatusLabel(paymentStatus)})`,
    });
  } else if (status === "rejected") {
    const claim = await prisma.orderReturn.updateMany({
      where: { id: returnId, status: "requested" },
      data: { status, resolvedAt: new Date() },
    });
    if (claim.count === 0) return;
    await logActivity({
      actor,
      action: "return.rejected",
      entityType: "order",
      entityId: orderId,
      orderId,
      summary: `Return rejected${str(formData, "notes") ? ` — ${str(formData, "notes")}` : ""}`,
    });
  } else {
    return;
  }

  revalidateStorefront();
  revalidatePath(`/admin/orders/${orderId}`);
}

/* ---------------------------------------------------------------- *
 * Deleting
 * ---------------------------------------------------------------- */

export async function deleteOrder(formData: FormData): Promise<void> {
  // Deleting removes an invoiced sale from the books, so only the owner may;
  // everyone else cancels instead.
  const actor = await requireRole("owner");
  const id = str(formData, "id");
  const redirectTo = str(formData, "redirectTo");
  if (!id) return;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { product: { select: { trackUnits: true } } } } },
  });
  if (!order) return;

  await prisma.$transaction(async (tx) => {
    if (order.holdsStock) {
      for (const item of order.items) {
        if (!item.productId) continue;

        if (item.product?.trackUnits) {
          // Free the devices before the line goes, or they'd stay "sold" with no order.
          await detachDevicesFromLine(tx, {
            product: { id: item.productId, name: item.name, costPrice: item.costPrice },
            orderItemId: item.id,
            qty: item.qty,
            type: "release",
            reference: order.reference,
            note: "Order deleted — device released",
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
          note: "Order deleted — stock released",
          actor,
        });
      }
    }
    // Like cancelling, deleting gives the coupon redemption back to the pool.
    if (order.discountId && !order.discountReleased) {
      await tx.discount.updateMany({
        where: { id: order.discountId, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
    }

    await tx.order.delete({ where: { id } });
  });

  revalidateStorefront();
  if (redirectTo.startsWith("/admin")) redirect(redirectTo);
}
