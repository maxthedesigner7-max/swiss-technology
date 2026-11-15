import "server-only";

import { cache } from "react";
import { prisma } from "@/lib/db";
import { DEFAULT_STORE_SETTINGS, type StoreSettings } from "@/lib/store-config";

export const SETTINGS_ID = "store";

/**
 * Reads the singleton store setting. If the row has not been created yet the
 * documented defaults are used, so a fresh database still renders and sells.
 * Cached per request, so a page that asks several times reads it once.
 */
export const getStoreSettings = cache(async (): Promise<StoreSettings> => {
  try {
    const row = await prisma.storeSetting.findUnique({ where: { id: SETTINGS_ID } });
    if (!row) return DEFAULT_STORE_SETTINGS;

    return {
      storeName: row.storeName || DEFAULT_STORE_SETTINGS.storeName,
      email: row.email || DEFAULT_STORE_SETTINGS.email,
      phone: row.phone || DEFAULT_STORE_SETTINGS.phone,
      whatsapp: row.whatsapp || DEFAULT_STORE_SETTINGS.whatsapp,
      street: row.street || DEFAULT_STORE_SETTINGS.street,
      city: row.city || DEFAULT_STORE_SETTINGS.city,
      country: row.country || DEFAULT_STORE_SETTINGS.country,
      trn: row.trn ?? "",
      deliveryEnabled: row.deliveryEnabled,
      requireAccount: row.requireAccount,
      returnWindowDays: Math.max(0, Math.min(365, Math.round(row.returnWindowDays ?? DEFAULT_STORE_SETTINGS.returnWindowDays))),
      deliveryFee: Math.max(0, Math.round(row.deliveryFee)),
      freeDeliveryOver: Math.max(0, Math.round(row.freeDeliveryOver)),
      vatRate: Math.max(0, Math.min(10000, Math.round(row.vatRate))),
      codEnabled: row.codEnabled,
      payInStoreEnabled: row.payInStoreEnabled,
      bankTransferEnabled: row.bankTransferEnabled,
      bankDetails: row.bankDetails?.trim() || null,
    };
  } catch {
    // Allows rendering before the first database push on a brand-new checkout.
    return DEFAULT_STORE_SETTINGS;
  }
});
