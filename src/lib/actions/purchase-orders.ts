"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { applyIntake } from "@/lib/inventory";
import { remainingUnits } from "@/lib/purchasing";

export type PurchaseOrderFormState = { error: string } | null;

type IncomingLine = { productId: string; qty: number; unitCost: number };

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function int(formData: FormData, key: string): number {
  const value = Number(str(formData, key).replace(/[^0-9-]/g, ""));
  return Number.isFinite(value) ? Math.round(value) : 0;
}

function parseExpectedDate(raw: string): Date | null | "invalid" {
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "invalid";
  const date = new Date(`${raw}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "invalid" : date;
}

async function nextReference(tx: Prisma.TransactionClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `PO-${year}-`;
  const last = await tx.purchaseOrder.findFirst({
    where: { reference: { startsWith: prefix } },
    orderBy: { reference: "desc" },
    select: { reference: true },
  });
  const next = last ? Number(last.reference.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(Number.isFinite(next) ? next : 1).padStart(3, "0")}`;
}

class AlreadyReceivedError extends Error {}

function revalidatePurchasing(id?: string, supplierId?: string | null) {
  revalidatePath("/admin/purchase-orders");
  revalidatePath("/admin/suppliers");
  revalidatePath("/admin");
  if (id) revalidatePath(`/admin/purchase-orders/${id}`);
  if (supplierId) revalidatePath(`/admin/suppliers/${supplierId}`);
}

export async function savePurchaseOrder(
  _previous: PurchaseOrderFormState,
  formData: FormData,
): Promise<PurchaseOrderFormState> {
  const actor = await requirePermission("purchasing");

  const id = str(formData, "id");
  const supplierId = str(formData, "supplierId");
  const notes = str(formData, "notes").slice(0, 1000) || null;
  const expectedAt = parseExpectedDate(str(formData, "expectedAt"));
  if (expectedAt === "invalid") return { error: "Enter a valid expected date." };

  if (!supplierId) return { error: "Choose a supplier." };
  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) return { error: "That supplier no longer exists." };

  let raw: unknown;
  try {
    raw = JSON.parse(str(formData, "items") || "[]");
  } catch {
    return { error: "The order lines could not be read. Please try again." };
  }
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: "Add at least one product to the purchase order." };
  }
  if (raw.length > 50) return { error: "A purchase order can have at most 50 lines." };

  const lines: IncomingLine[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") {
      return { error: "One of the order lines is invalid." };
    }
    const record = entry as Record<string, unknown>;
    const productId = String(record.productId ?? "").trim();
    const qty = Math.round(Number(record.qty));
    const unitCost = Math.round(Number(record.unitCost));
    if (!productId || !Number.isFinite(qty) || qty < 1 || qty > 1000) {
      return { error: "Every line needs a product and a quantity between 1 and 1,000." };
    }
    if (!Number.isFinite(unitCost) || unitCost < 0 || unitCost > 1_000_000) {
      return { error: "Every line needs a valid unit cost." };
    }
    lines.push({ productId, qty, unitCost });
  }

  const products = await prisma.product.findMany({
    where: { id: { in: [...new Set(lines.map((line) => line.productId))] } },
    select: { id: true, name: true },
  });
  const productById = new Map(products.map((product) => [product.id, product]));
  if (products.length !== new Set(lines.map((line) => line.productId)).size) {
    return { error: "One of the products no longer exists." };
  }

  const itemsData = lines.map((line) => ({
    productId: line.productId,
    productName: productById.get(line.productId)?.name ?? "Product",
    qtyOrdered: line.qty,
    qtyReceived: 0,
    unitCost: line.unitCost,
  }));
  const total = itemsData.reduce((sum, line) => sum + line.qtyOrdered * line.unitCost, 0);

  if (id) {
    const existing = await prisma.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
    if (!existing) return { error: "That purchase order no longer exists." };
    if (existing.status !== "draft") return { error: "Only draft purchase orders can be edited." };

    await prisma.$transaction(async (tx) => {
      await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          supplierId,
          supplierName: supplier.name,
          expectedAt,
          notes,
          total,
          items: { create: itemsData },
        },
      });
    });

    await logActivity({
      actor,
      action: "purchase_order.updated",
      entityType: "purchase_order",
      entityId: id,
      summary: `Purchase order updated — ${existing.reference} · ${supplier.name} · ${itemsData.length} line${
        itemsData.length === 1 ? "" : "s"
      } · AED ${total.toLocaleString("en-AE")}`,
      meta: { supplier: supplier.name, total, lines: itemsData.length },
    });

    revalidatePurchasing(id, supplierId);
    redirect(`/admin/purchase-orders/${id}?ok=updated`);
  }

  const created = await prisma.$transaction(async (tx) => {
    const reference = await nextReference(tx);
    return tx.purchaseOrder.create({
      data: {
        reference,
        supplierId,
        supplierName: supplier.name,
        expectedAt,
        notes,
        total,
        items: { create: itemsData },
      },
    });
  });

  await logActivity({
    actor,
    action: "purchase_order.created",
    entityType: "purchase_order",
    entityId: created.id,
    summary: `Purchase order ${created.reference} drafted — ${supplier.name} · ${itemsData.length} line${
      itemsData.length === 1 ? "" : "s"
    } · AED ${total.toLocaleString("en-AE")}`,
    meta: { supplier: supplier.name, total, lines: itemsData.length },
  });

  revalidatePurchasing(created.id, supplierId);
  redirect(`/admin/purchase-orders/${created.id}?ok=created`);
}

export async function markPurchaseOrderOrdered(formData: FormData): Promise<void> {
  const actor = await requirePermission("purchasing");
  const id = str(formData, "id");
  if (!id) return;

  const po = await prisma.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
  if (!po) redirect("/admin/purchase-orders");
  if (po.status !== "draft") redirect(`/admin/purchase-orders/${id}?error=status`);
  if (po.items.length === 0) redirect(`/admin/purchase-orders/${id}?error=empty`);

  await prisma.purchaseOrder.update({
    where: { id },
    data: { status: "ordered", orderedAt: new Date() },
  });

  await logActivity({
    actor,
    action: "purchase_order.ordered",
    entityType: "purchase_order",
    entityId: id,
    summary: `Purchase order sent — ${po.reference} · ${po.supplierName} · ${
      remainingUnits(po.items)
    } unit${remainingUnits(po.items) === 1 ? "" : "s"} expected`,
  });

  revalidatePurchasing(id, po.supplierId);
  redirect(`/admin/purchase-orders/${id}?ok=ordered`);
}

export async function cancelPurchaseOrder(formData: FormData): Promise<void> {
  const actor = await requirePermission("purchasing");
  const id = str(formData, "id");
  if (!id) return;

  const po = await prisma.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
  if (!po) redirect("/admin/purchase-orders");
  if (po.status !== "draft" && po.status !== "ordered" && po.status !== "partially-received") {
    redirect(`/admin/purchase-orders/${id}?error=status`);
  }

  await prisma.purchaseOrder.update({
    where: { id },
    data: { status: "cancelled", cancelledAt: new Date() },
  });

  await logActivity({
    actor,
    action: "purchase_order.cancelled",
    entityType: "purchase_order",
    entityId: id,
    summary: `Purchase order cancelled — ${po.reference} · ${po.supplierName}${
      po.items.some((item) => item.qtyReceived > 0) ? " (received units are kept on the ledger)" : ""
    }`,
  });

  revalidatePurchasing(id, po.supplierId);
  redirect(`/admin/purchase-orders/${id}?ok=cancelled`);
}

export async function deletePurchaseOrder(formData: FormData): Promise<void> {
  const actor = await requirePermission("purchasing");
  const id = str(formData, "id");
  if (!id) return;

  const po = await prisma.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
  if (!po) redirect("/admin/purchase-orders");
  if (po.items.some((item) => item.qtyReceived > 0)) {
    redirect(`/admin/purchase-orders/${id}?error=received`);
  }
  if (po.status !== "draft" && po.status !== "cancelled") {
    redirect(`/admin/purchase-orders/${id}?error=status`);
  }

  await prisma.purchaseOrder.delete({ where: { id } });

  await logActivity({
    actor,
    action: "purchase_order.deleted",
    entityType: "purchase_order",
    entityId: id,
    summary: `Purchase order deleted — ${po.reference} · ${po.supplierName} (no stock had been received)`,
  });

  revalidatePurchasing(undefined, po.supplierId);
  redirect("/admin/purchase-orders?ok=deleted");
}

export async function receivePurchaseOrder(formData: FormData): Promise<void> {
  const actor = await requirePermission("purchasing");
  const id = str(formData, "id");
  if (!id) return;

  const po = await prisma.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
  if (!po) redirect("/admin/purchase-orders");
  if (po.status !== "ordered" && po.status !== "partially-received") {
    redirect(`/admin/purchase-orders/${id}?error=status`);
  }

  const receipts = po.items
    .map((item) => ({ item, qty: Math.max(0, int(formData, `qty_${item.id}`)) }))
    .filter((entry) => entry.qty > 0);

  if (receipts.length === 0) redirect(`/admin/purchase-orders/${id}?error=empty`);

  for (const receipt of receipts) {
    const remaining = receipt.item.qtyOrdered - receipt.item.qtyReceived;
    if (receipt.qty > remaining) redirect(`/admin/purchase-orders/${id}?error=quantity`);
    if (!receipt.item.productId) redirect(`/admin/purchase-orders/${id}?error=product`);
  }

  const productIds = [...new Set(receipts.map((receipt) => receipt.item.productId as string))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      slug: true,
      stock: true,
      costPrice: true,
      status: true,
      trackUnits: true,
    },
  });
  const balances = new Map(products.map((product) => [product.id, { ...product }]));
  if (products.length !== productIds.length) {
    redirect(`/admin/purchase-orders/${id}?error=product`);
  }

  const receiptByItem = new Map(receipts.map((receipt) => [receipt.item.id, receipt.qty]));
  const allReceived = po.items.every(
    (item) => item.qtyReceived + (receiptByItem.get(item.id) ?? 0) >= item.qtyOrdered,
  );
  let unitsReceived = 0;

  try {
    await prisma.$transaction(async (tx) => {
      for (const { item, qty } of receipts) {
        const product = balances.get(item.productId as string);
        if (!product) throw new Error("Product missing during receipt");

        // Claim the line first: a second click (or a colleague) receiving the
        // same units finds the count already moved and stops here.
        const claimed = await tx.purchaseOrderItem.updateMany({
          where: { id: item.id, qtyReceived: item.qtyReceived },
          data: { qtyReceived: { increment: qty } },
        });
        if (claimed.count === 0) throw new AlreadyReceivedError();

        const applied = await applyIntake(tx, {
          product,
          qty,
          unitCost: item.unitCost,
          reference: po.reference,
          note: `Received against ${po.reference} · ${po.supplierName}`,
          actor,
          // Tracked devices are created here; the IMEI is typed in afterwards.
          serials: product.trackUnits ? [] : undefined,
        });

        balances.set(product.id, {
          ...product,
          stock: applied.newStock,
          costPrice: applied.blendedCost,
          status: product.status === "sold" ? "active" : product.status,
        });
        unitsReceived += qty;
      }

      await tx.purchaseOrder.update({
        where: { id },
        data: {
          status: allReceived ? "received" : "partially-received",
          ...(allReceived ? { receivedAt: new Date() } : {}),
        },
      });
    });
  } catch (error) {
    // Someone else booked these units in a moment ago; show the order as it is now.
    if (error instanceof AlreadyReceivedError) redirect(`/admin/purchase-orders/${id}?error=status`);
    throw error;
  }

  await logActivity({
    actor,
    action: "purchase_order.received",
    entityType: "purchase_order",
    entityId: id,
    summary: `Received ${unitsReceived} unit${unitsReceived === 1 ? "" : "s"} — ${po.reference} · ${
      po.supplierName
    } · stock and weighted cost updated${allReceived ? " · fully received" : ""}`,
    meta: {
      units: unitsReceived,
      status: allReceived ? "received" : "partially-received",
    },
  });

  revalidatePurchasing(id, po.supplierId);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath("/");
  for (const product of balances.values()) {
    revalidatePath(`/products/${product.slug}`);
  }

  redirect(`/admin/purchase-orders/${id}?ok=received&units=${unitsReceived}`);
}
