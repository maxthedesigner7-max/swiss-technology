import { FULFILLMENT_OPTIONS, PAYMENT_OPTIONS } from "@/lib/site";

/**
 * Plain settings shape shared by server pages/actions and the checkout client.
 * Database rows are normalised into this object by `getStoreSettings()`.
 */
export type StoreSettings = {
  storeName: string;
  email: string;
  phone: string;
  whatsapp: string;
  street: string;
  city: string;
  country: string;
  trn: string;
  deliveryEnabled: boolean; // false = in-store pickup only
  requireAccount: boolean; // shoppers sign in or create an account before checkout
  returnWindowDays: number; // days after delivery a return can be requested from My account; 0 = off
  deliveryFee: number;
  freeDeliveryOver: number;
  vatRate: number; // basis points, 500 = 5%
  codEnabled: boolean;
  payInStoreEnabled: boolean;
  bankTransferEnabled: boolean;
  bankDetails: string | null;
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: "Swiss Technology",
  email: "office.swisstechnology@gmail.com",
  phone: "+971 56 789 4691",
  whatsapp: "971567894691",
  street: "Shop No. A4, Smart Orbit Electronic Market, Industrial Area 2",
  city: "Sharjah",
  country: "United Arab Emirates",
  trn: "",
  deliveryEnabled: true,
  requireAccount: true,
  returnWindowDays: 7,
  deliveryFee: 25,
  freeDeliveryOver: 1000,
  vatRate: 500,
  codEnabled: true,
  payInStoreEnabled: true,
  bankTransferEnabled: true,
  bankDetails: null,
};

export function deliveryFeeForStore(
  subtotal: number,
  fulfillment: string,
  settings: Pick<StoreSettings, "deliveryFee" | "freeDeliveryOver">,
): number {
  if (fulfillment === "pickup") return 0;
  if (settings.freeDeliveryOver > 0 && subtotal >= settings.freeDeliveryOver) return 0;
  return Math.max(0, settings.deliveryFee);
}

export function vatBreakdownAtRate(gross: number, rateBps: number): { net: number; vat: number } {
  const rate = Math.max(0, Number.isFinite(rateBps) ? rateBps : 0) / 10000;
  if (!rate) return { net: gross, vat: 0 };
  const net = Math.round(gross / (1 + rate));
  return { net, vat: gross - net };
}

export function vatRatePercent(rateBps: number): string {
  return (Math.max(0, rateBps) / 100).toFixed(2).replace(/\.?0+$/, "");
}

type PaymentSettings = Pick<
  StoreSettings,
  "deliveryEnabled" | "codEnabled" | "payInStoreEnabled" | "bankTransferEnabled"
>;

/** Delivery and/or pickup, as offered at checkout. Pickup is always available. */
export function enabledFulfillmentOptions(settings: Pick<StoreSettings, "deliveryEnabled">) {
  return FULFILLMENT_OPTIONS.filter((option) => option.value !== "delivery" || settings.deliveryEnabled);
}

export function enabledPaymentOptions(settings: PaymentSettings) {
  return PAYMENT_OPTIONS.filter((option) => {
    // Cash on delivery needs a courier, so it goes when delivery is switched off.
    if (option.value === "cash-on-delivery") return settings.codEnabled && settings.deliveryEnabled;
    if (option.value === "pay-in-store") return settings.payInStoreEnabled;
    return settings.bankTransferEnabled;
  });
}

/**
 * The enabled payment methods that fit the chosen fulfilment: cash on delivery
 * needs a courier, paying at the store needs a pickup. Bank transfer fits both.
 */
export function paymentOptionsFor(settings: PaymentSettings, fulfillment: string) {
  return enabledPaymentOptions(settings).filter((option) => {
    if (option.value === "cash-on-delivery") return fulfillment === "delivery";
    if (option.value === "pay-in-store") return fulfillment === "pickup";
    return true;
  });
}

export function enabledPaymentValues(settings: PaymentSettings): string[] {
  return enabledPaymentOptions(settings).map((option) => option.value);
}
