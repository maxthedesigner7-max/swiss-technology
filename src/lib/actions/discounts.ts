"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { revalidateStorefront } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { rateLimit, requestIp } from "@/lib/rate-limit";
import {
  DISCOUNT_TYPES,
  evaluateDiscount,
  isValidDiscountCode,
  normalizeDiscountCode,
  type DiscountType,
} from "@/lib/discounts";
import { messageLocale, storefrontMessages } from "@/lib/storefront-messages";

export type DiscountFormState = { error: string } | null;

export type DiscountPreviewState =
  | { ok: true; amount: number; label: string }
  | { ok: false; message: string }
  | null;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function int(formData: FormData, key: string, fallback = 0): number {
  const value = Number(str(formData, key).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(value) ? Math.round(value) : fallback;
}

function parseDate(value: string, endOfDay = false): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function saveDiscount(
  _prev: DiscountFormState,
  formData: FormData,
): Promise<DiscountFormState> {
  const actor = await requirePermission("discounts");

  const id = str(formData, "id");
  const code = normalizeDiscountCode(str(formData, "code"));
  const description = str(formData, "description") || null;
  const type = str(formData, "type");
  const minSubtotal = Math.max(0, int(formData, "minSubtotal"));
  const maxUsesRaw = str(formData, "maxUses");
  const maxUses = maxUsesRaw ? Math.max(1, int(formData, "maxUses")) : null;
  const startsAt = parseDate(str(formData, "startsAt"));
  const endsAt = parseDate(str(formData, "endsAt"), true);
  const active = formData.get("active") === "on";

  if (!isValidDiscountCode(code)) {
    return { error: "Use 2–32 letters, numbers, hyphens or underscores for the code." };
  }
  if (!DISCOUNT_TYPES.includes(type as DiscountType)) {
    return { error: "Choose a valid discount type." };
  }
  if (startsAt && endsAt && endsAt < startsAt) {
    return { error: "The end date must be after the start date." };
  }

  let value = 0;
  if (type === "percentage") {
    const percent = Number(str(formData, "value"));
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) {
      return { error: "Enter a percentage between 0 and 100." };
    }
    value = Math.round(percent * 100);
  } else if (type === "fixed") {
    value = int(formData, "value");
    if (value <= 0) return { error: "Enter a fixed amount greater than zero." };
  } else if (type === "free-delivery") {
    value = 0;
  }

  const existing = await prisma.discount.findUnique({ where: { code } });
  if (existing && existing.id !== id) return { error: "That code already exists." };

  const data = { code, description, type, value, minSubtotal, maxUses, startsAt, endsAt, active };

  if (id) {
    const current = await prisma.discount.findUnique({ where: { id } });
    if (!current) return { error: "Discount not found." };
    await prisma.discount.update({ where: { id }, data });
    await logActivity({
      actor,
      action: "discount.updated",
      entityType: "discount",
      entityId: id,
      summary: `Discount updated — ${code} · ${type}`,
    });
  } else {
    const created = await prisma.discount.create({ data });
    await logActivity({
      actor,
      action: "discount.created",
      entityType: "discount",
      entityId: created.id,
      summary: `Discount created — ${code} · ${type}`,
    });
  }

  revalidatePath("/admin/discounts");
  revalidatePath("/checkout");
  revalidatePath("/ar/checkout");
  revalidatePath("/ar/checkout");
  redirect("/admin/discounts?updated=1");
}

export async function toggleDiscount(formData: FormData): Promise<void> {
  const actor = await requirePermission("discounts");
  const id = str(formData, "id");
  if (!id) return;

  const discount = await prisma.discount.findUnique({ where: { id } });
  if (!discount) return;

  await prisma.discount.update({ where: { id }, data: { active: !discount.active } });
  await logActivity({
    actor,
    action: "discount.toggled",
    entityType: "discount",
    entityId: id,
    summary: `Discount ${discount.active ? "deactivated" : "activated"} — ${discount.code}`,
  });

  revalidatePath("/admin/discounts");
  revalidatePath("/checkout");
  revalidatePath("/ar/checkout");
}

export async function deleteDiscount(formData: FormData): Promise<void> {
  const actor = await requirePermission("discounts");
  const id = str(formData, "id");
  if (!id) return;

  const discount = await prisma.discount.findUnique({ where: { id } });
  if (!discount || discount.usedCount > 0) return;

  await prisma.discount.delete({ where: { id } });
  await logActivity({
    actor,
    action: "discount.deleted",
    entityType: "discount",
    entityId: id,
    summary: `Discount deleted — ${discount.code}`,
  });

  revalidatePath("/admin/discounts");
  revalidatePath("/checkout");
  revalidatePath("/ar/checkout");
}

/**
 * Read-only preview used by the checkout coupon field. The order action always
 * evaluates the code again inside its transaction before accepting it.
 */
export async function previewDiscount(input: {
  code: string;
  subtotal: number;
  deliveryFee: number;
  fulfillment: string;
  locale?: string;
}): Promise<DiscountPreviewState> {
  const t = storefrontMessages(messageLocale(input.locale));
  const ip = await requestIp();
  const limit = await rateLimit(`discount-preview:${ip}`, 30, 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: t.codeTooMany };
  }

  const code = normalizeDiscountCode(String(input.code ?? ""));
  if (!code) return { ok: false, message: t.codeEnter };
  if (!isValidDiscountCode(code)) return { ok: false, message: t.codeLooksWrong };

  const subtotal = Math.max(0, Math.round(Number(input.subtotal)));
  const deliveryFee = Math.max(0, Math.round(Number(input.deliveryFee)));
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return { ok: false, message: t.codeNeedsItem };
  }

  const discount = await prisma.discount.findUnique({ where: { code } });
  if (!discount) return { ok: false, message: t.codeNotFound };

  const result = evaluateDiscount(discount, {
    subtotal,
    deliveryFee,
    fulfillment: input.fulfillment === "pickup" ? "pickup" : "delivery",
  }, new Date(), t);

  return result.ok
    ? { ok: true, amount: result.amount, label: result.label }
    : { ok: false, message: result.message };
}
