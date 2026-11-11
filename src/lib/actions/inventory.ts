"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { applyIntake, logStockMovement } from "@/lib/inventory";
import { receiveUnits, STOCKED_UNIT_STATUSES } from "@/lib/units";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function int(formData: FormData, key: string): number | null {
  const raw = str(formData, key);
  if (!raw) return null;
  const value = Number(raw.replace(/[^0-9-]/g, ""));
  return Number.isFinite(value) ? Math.round(value) : null;
}

class StockChangedError extends Error {}

function revalidateStock(slug?: string) {
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/admin");
  revalidatePath("/shop");
  revalidatePath("/");
  if (slug) revalidatePath(`/products/${slug}`);
}

/** Receives new units: increments stock, blends the cost and dates the batch. */
export async function receiveStock(formData: FormData): Promise<void> {
  const actor = await requirePermission("inventory");

  const productId = str(formData, "productId");
  const qty = int(formData, "qty");
  const unitCostInput = int(formData, "unitCost");
  const supplier = str(formData, "supplier").slice(0, 120) || null;
  const note = str(formData, "note").slice(0, 300) || null;
  const serials = str(formData, "serials")
    .split(/\r?\n/)
    .map((serial) => serial.trim())
    .filter(Boolean)
    .slice(0, 500);

  if (!productId || qty === null || qty <= 0 || qty > 500) {
    redirect("/admin/inventory?error=quantity");
  }
  if (unitCostInput !== null && unitCostInput < 0) {
    redirect("/admin/inventory?error=cost");
  }
  if (serials.length > qty) {
    redirect("/admin/inventory?error=serials");
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) redirect("/admin/inventory?error=product");

  const unitCost = unitCostInput ?? product.costPrice;
  let newStock = product.stock + qty;

  await prisma.$transaction(async (tx) => {
    const applied = await applyIntake(tx, {
      product,
      qty,
      unitCost,
      reference: supplier,
      note,
      actor,
      serials,
    });
    newStock = applied.newStock;
  });

  await logActivity({
    actor,
    action: "stock.intake",
    entityType: "product",
    entityId: productId,
    summary: `Stock received — ${product.name} ×${qty}${
      unitCost > 0 ? ` at AED ${unitCost.toLocaleString("en-AE")}` : ""
    }${supplier ? ` (${supplier})` : ""} · now ${newStock} on hand`,
  });

  revalidateStock(product.slug);
  revalidatePath("/admin/serials");
  redirect(`/admin/inventory?ok=intake&product=${encodeURIComponent(product.name)}`);
}

/** Corrects stock (damage, count fix, trade-in). Requires a written reason. */
export async function adjustStock(formData: FormData): Promise<void> {
  const actor = await requirePermission("inventory");

  const productId = str(formData, "productId");
  const delta = int(formData, "delta");
  const reason = str(formData, "reason").slice(0, 200);

  if (!productId || delta === null || delta === 0) {
    redirect("/admin/inventory?error=delta");
  }
  if (!reason) {
    redirect("/admin/inventory?error=reason");
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) redirect("/admin/inventory?error=product");

  const newStock = product.stock + delta;
  if (newStock < 0) {
    redirect("/admin/inventory?error=below-zero");
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (product.trackUnits) {
        // Tracked stock is made of devices: count fixes move real devices.
        if (delta > 0) {
          await receiveUnits(tx, {
            product,
            qty: delta,
            unitCost: product.costPrice,
            reference: "Manual adjustment",
            note: reason,
            actor,
          });
        } else {
          const devices = await tx.productUnit.findMany({
            where: { productId, status: { in: [...STOCKED_UNIT_STATUSES] } },
            orderBy: { stockedAt: "asc" },
            select: { id: true, serial: true, costPrice: true },
            take: Math.abs(delta),
          });
          if (devices.length < Math.abs(delta)) {
            throw new Error("Not enough device records to write off — check the Devices panel.");
          }
          await tx.productUnit.updateMany({
            where: { id: { in: devices.map((device) => device.id) } },
            data: { status: "faulty", note: reason },
          });
          await tx.product.update({
            where: { id: productId },
            data: { stock: { decrement: devices.length } },
          });
          for (const device of devices) {
            await logStockMovement(tx, {
              productId,
              productName: product.name,
              type: "adjustment",
              qty: -1,
              unitCost: device.costPrice ?? product.costPrice,
              unitId: device.id,
              unitSerial: device.serial,
              reference: "Manual adjustment",
              note: reason,
              actor,
            });
          }
        }
        return;
      }

      // Applied as a change, not a fixed number, and never below zero: an
      // order may have sold a unit since this page was loaded.
      const adjusted = await tx.product.updateMany({
        where: { id: productId, ...(delta < 0 ? { stock: { gte: -delta } } : {}) },
        data: {
          stock: { increment: delta },
          ...(product.stock === 0 && delta > 0 ? { stockedAt: new Date() } : {}),
        },
      });
      if (adjusted.count === 0) throw new StockChangedError();

      await logStockMovement(tx, {
        productId,
        productName: product.name,
        type: "adjustment",
        qty: delta,
        unitCost: product.costPrice,
        reference: "Manual adjustment",
        note: reason,
        actor,
      });
    });
  } catch (error) {
    if (error instanceof StockChangedError) redirect("/admin/inventory?error=below-zero");
    throw error;
  }

  await logActivity({
    actor,
    action: "stock.adjustment",
    entityType: "product",
    entityId: productId,
    summary: `Stock adjusted — ${product.name} ${delta > 0 ? "+" : ""}${delta} (${reason}) · now ${newStock} on hand`,
  });

  revalidateStock(product.slug);
  redirect(`/admin/inventory?ok=adjustment&product=${encodeURIComponent(product.name)}`);
}
