"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { SETTINGS_ID } from "@/lib/settings";

export type SettingsFormState = { error: string } | { ok: true } | null;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function int(formData: FormData, key: string, fallback = 0): number {
  const value = Number(str(formData, key).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(value) ? Math.round(value) : fallback;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function saveSettings(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const actor = await requirePermission("settings");

  const storeName = str(formData, "storeName");
  const email = str(formData, "email");
  const phone = str(formData, "phone");
  const whatsapp = str(formData, "whatsapp").replace(/\D/g, "");
  const street = str(formData, "street");
  const city = str(formData, "city");
  const country = str(formData, "country");
  const trn = str(formData, "trn");
  const deliveryEnabled = formData.get("deliveryEnabled") === "on";
  const requireAccount = formData.get("requireAccount") === "on";
  const returnWindowDays = int(formData, "returnWindowDays");
  const deliveryFee = int(formData, "deliveryFee");
  const freeDeliveryOver = int(formData, "freeDeliveryOver");
  const vatPercent = Number(str(formData, "vatRate"));
  const codEnabled = formData.get("codEnabled") === "on";
  const payInStoreEnabled = formData.get("payInStoreEnabled") === "on";
  const bankTransferEnabled = formData.get("bankTransferEnabled") === "on";
  const bankDetails = str(formData, "bankDetails") || null;

  if (storeName.length < 2) return { error: "Enter the store name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid store email address." };
  if (phone.replace(/\D/g, "").length < 7) return { error: "Enter a valid store phone number." };
  if (whatsapp.length < 7) return { error: "Enter a valid WhatsApp number with country code." };
  if (street.length < 4) return { error: "Enter the store street address." };
  if (!city) return { error: "Enter the store city." };
  if (!country) return { error: "Enter the store country." };
  if (!Number.isFinite(vatPercent) || vatPercent < 0 || vatPercent > 100) {
    return { error: "VAT rate must be between 0 and 100." };
  }
  if (deliveryFee < 0) return { error: "Delivery fee cannot be negative." };
  if (returnWindowDays < 0 || returnWindowDays > 365) {
    return { error: "Online return requests: enter 0 to 365 days (0 turns them off)." };
  }
  if (freeDeliveryOver < 0) return { error: "Free-delivery threshold cannot be negative." };
  if (!(codEnabled && deliveryEnabled) && !payInStoreEnabled && !bankTransferEnabled) {
    return {
      error: deliveryEnabled
        ? "Enable at least one payment method."
        : "With delivery off, enable pay in store or bank transfer — cash on delivery needs delivery.",
    };
  }

  const data = {
    storeName,
    email,
    phone,
    whatsapp,
    street,
    city,
    country,
    trn,
    deliveryEnabled,
    requireAccount,
    returnWindowDays,
    deliveryFee,
    freeDeliveryOver,
    vatRate: Math.round(vatPercent * 100),
    codEnabled,
    payInStoreEnabled,
    bankTransferEnabled,
    bankDetails,
  };

  await prisma.storeSetting.upsert({
    where: { id: SETTINGS_ID },
    update: data,
    create: { id: SETTINGS_ID, ...data },
  });

  await logActivity({
    actor,
    action: "settings.updated",
    entityType: "settings",
    entityId: SETTINGS_ID,
    summary: "Store settings updated — contact, delivery, VAT and payment options",
    meta: { deliveryFee, freeDeliveryOver, vatRate: data.vatRate },
  });

  revalidatePath("/admin/settings");
  revalidatePath("/checkout");
  revalidatePath("/ar/checkout");
  revalidatePath("/admin/orders");
  return { ok: true };
}
