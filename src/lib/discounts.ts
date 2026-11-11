import { storefrontMessages, type StorefrontMessages } from "@/lib/storefront-messages";

export const DISCOUNT_TYPES = ["percentage", "fixed", "free-delivery"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const DISCOUNT_TYPE_LABELS: Record<string, string> = {
  percentage: "Percentage off",
  fixed: "Fixed amount off",
  "free-delivery": "Free delivery",
};

export type DiscountLike = {
  code: string;
  type: string;
  value: number;
  minSubtotal: number;
  maxUses: number | null;
  usedCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
};

export type DiscountEvaluation =
  | { ok: true; amount: number; label: string }
  | { ok: false; message: string };

export const MAX_DISCOUNT_CODE_LENGTH = 32;

export function normalizeDiscountCode(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidDiscountCode(value: string): boolean {
  return /^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(normalizeDiscountCode(value));
}

export function discountValueLabel(type: string, value: number): string {
  if (type === "percentage") {
    const percent = value / 100;
    return `${percent.toLocaleString("en-AE", { maximumFractionDigits: 2 })}% off`;
  }
  if (type === "fixed") return `AED ${value.toLocaleString("en-AE")} off`;
  return "Free delivery";
}

export function discountAmountForSnapshot(
  type: string | null,
  value: number,
  subtotal: number,
  deliveryFee: number,
): number {
  if (!type) return 0;
  if (type === "percentage") {
    return Math.min(Math.max(0, subtotal), Math.round((Math.max(0, subtotal) * Math.max(0, value)) / 10000));
  }
  if (type === "fixed") return Math.min(Math.max(0, subtotal), Math.max(0, value));
  if (type === "free-delivery") return Math.max(0, deliveryFee);
  return 0;
}

export function evaluateDiscount(
  discount: DiscountLike,
  {
    subtotal,
    deliveryFee,
    fulfillment,
  }: { subtotal: number; deliveryFee: number; fulfillment: string },
  now = new Date(),
  t: StorefrontMessages = storefrontMessages("en"),
): DiscountEvaluation {
  if (!discount.active) return { ok: false, message: t.codeInactive };
  if (discount.startsAt && discount.startsAt > now) {
    return { ok: false, message: t.codeNotYet };
  }
  if (discount.endsAt && discount.endsAt < now) {
    return { ok: false, message: t.codeExpired };
  }
  if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) {
    return { ok: false, message: t.codeLimit };
  }
  if (subtotal < discount.minSubtotal) {
    return {
      ok: false,
      message: t.codeMinSpend(discount.minSubtotal),
    };
  }

  if (discount.type === "free-delivery") {
    if (fulfillment === "pickup") {
      return { ok: false, message: t.codeNoPickup };
    }
    if (deliveryFee <= 0) {
      return { ok: false, message: t.codeAlreadyFree };
    }
    return { ok: true, amount: deliveryFee, label: `${discount.code} — ${t.freeDelivery}` };
  }

  const amount = discountAmountForSnapshot(discount.type, discount.value, subtotal, deliveryFee);
  if (amount <= 0) {
    return { ok: false, message: t.codeNoEffect };
  }

  return {
    ok: true,
    amount,
    label: `${discount.code} — ${
      discount.type === "percentage"
        ? t.percentOff((discount.value / 100).toLocaleString("en-AE", { maximumFractionDigits: 2 }))
        : t.amountOff(discount.value)
    }`,
  };
}

export function discountStatus(
  discount: Pick<DiscountLike, "active" | "startsAt" | "endsAt" | "maxUses" | "usedCount">,
  now = new Date(),
): { key: string; label: string; className: string } {
  if (!discount.active) {
    return { key: "inactive", label: "Inactive", className: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200" };
  }
  if (discount.startsAt && discount.startsAt > now) {
    return { key: "scheduled", label: "Scheduled", className: "bg-sky-50 text-sky-700 ring-1 ring-sky-200" };
  }
  if (discount.endsAt && discount.endsAt < now) {
    return { key: "expired", label: "Expired", className: "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200" };
  }
  if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) {
    return { key: "exhausted", label: "Used up", className: "bg-amber-50 text-amber-700 ring-1 ring-amber-200" };
  }
  return { key: "active", label: "Active", className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" };
}
