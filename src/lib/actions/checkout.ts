"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { revalidateStorefront } from "@/lib/revalidate";
import { logActivity } from "@/lib/activity";
import { getActiveSale, withSale } from "@/lib/banners";
import { accountCopy } from "@/i18n/account-copy";
import { rememberCheckoutAddress } from "@/lib/account";
import { getCustomer } from "@/lib/customer-auth";
import { linkCustomer } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { evaluateDiscount, normalizeDiscountCode } from "@/lib/discounts";
import { logStockMovement } from "@/lib/inventory";
import { sendOrQueueMail } from "@/lib/email-queue";
import { mailConfigured } from "@/lib/mailer";
import { receiptEmail } from "@/lib/order-email";
import { absoluteUrl, receiptPath } from "@/lib/receipt";
import { FIELD_LIMITS, tooLongMessage } from "@/lib/form-limits";
import { withFreshReference } from "@/lib/order-reference";
import { getStoreSettings } from "@/lib/settings";
import { rateLimit, requestIp } from "@/lib/rate-limit";
import { messageLocale, storefrontMessages } from "@/lib/storefront-messages";
import { attachDevicesToLine, InsufficientStockError } from "@/lib/units";
import {
  deliveryFeeForStore,
  enabledFulfillmentOptions,
  paymentOptionsFor,
} from "@/lib/store-config";
import {
  paymentLabel,
  paymentStatusForMethod,
} from "@/lib/site";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LINES = 20;
const MAX_QTY = 10;

export type PlacedOrderItem = { name: string; qty: number; price: number };

export type PlacedOrder = {
  reference: string;
  customer: string;
  email: string;
  phone: string;
  emirate: string | null;
  address: string | null;
  notes: string | null;
  fulfillment: string;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  discountCode: string | null;
  discountAmount: number;
  total: number;
  items: PlacedOrderItem[];
  /** The customer's private order page (receipt + status), relative and absolute. */
  receiptPath: string;
  receiptUrl: string;
  /** True when a receipt email is on its way to `email`. */
  emailed: boolean;
};

export type CheckoutValues = {
  name: string;
  email: string;
  phone: string;
  emirate: string;
  address: string;
  notes: string;
  fulfillment: string;
  paymentMethod: string;
  discountCode: string;
};

export type CheckoutState =
  | { ok: true; order: PlacedOrder }
  | { ok: false; message: string; values?: CheckoutValues }
  | null;

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

type IncomingLine = { slug: string; qty: number };

function parseLines(raw: string): IncomingLine[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Map<string, number>();
    for (const item of parsed) {
      if (!item || typeof item.slug !== "string" || !item.slug) continue;
      const qty = Math.floor(Number(item.qty));
      if (!Number.isFinite(qty) || qty < 1) continue;
      seen.set(item.slug, Math.min(MAX_QTY, (seen.get(item.slug) ?? 0) + qty));
    }
    return [...seen].slice(0, MAX_LINES).map(([slug, qty]) => ({ slug, qty }));
  } catch {
    return [];
  }
}

class OutOfStockError extends Error {
  constructor(readonly productName: string) {
    super(`Out of stock: ${productName}`);
  }
}

class DiscountCodeError extends Error {}

type AppliedDiscount = {
  id: string;
  code: string;
  type: string;
  value: number;
  amount: number;
};

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const values: CheckoutValues = {
    name: str(formData, "name"),
    email: str(formData, "email"),
    phone: str(formData, "phone"),
    emirate: str(formData, "emirate"),
    address: str(formData, "address"),
    notes: str(formData, "notes"),
    fulfillment: str(formData, "fulfillment"),
    paymentMethod: str(formData, "paymentMethod"),
    discountCode: normalizeDiscountCode(str(formData, "discountCode")),
  };

  const locale = messageLocale(formData.get("locale"));
  const t = storefrontMessages(locale);

  const ip = await requestIp();
  const limit = await rateLimit(`checkout:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: t.tooManyOrders,
      values,
    };
  }

  const [settings, account] = await Promise.all([getStoreSettings(), getCustomer()]);
  if (settings.requireAccount && !account) {
    return { ok: false, message: accountCopy(locale).msg.signInToCheckout, values };
  }

  // Only what the store offers: with delivery off, every order is a pickup.
  const fulfillmentOptions = enabledFulfillmentOptions(settings);
  const fulfillment = fulfillmentOptions.some((option) => option.value === values.fulfillment)
    ? values.fulfillment
    : fulfillmentOptions[0].value;
  // Cash on delivery only with delivery, pay-in-store only with pickup.
  const payments = paymentOptionsFor(settings, fulfillment);
  const selectedPayment = payments.find((option) => option.value === values.paymentMethod);
  const paymentMethod = selectedPayment?.value ?? payments[0]?.value ?? "";

  if (!paymentMethod) {
    return {
      ok: false,
      message:
        fulfillment === "delivery"
          ? t.noDeliveryPayment
          : t.noPayment,
      values,
    };
  }

  // The mobile number is how we confirm every order; email is optional.
  if (values.name.length < 2) return { ok: false, message: t.fullNameRequired, values };
  if (!values.phone) return { ok: false, message: t.phoneRequired, values };
  if (values.phone.replace(/\D/g, "").length < 7) {
    return { ok: false, message: t.phoneInvalid, values };
  }
  if (values.email && !EMAIL_RE.test(values.email)) {
    return { ok: false, message: t.emailInvalid, values };
  }
  const tooLong = tooLongMessage([
    [t.fields.name, values.name, FIELD_LIMITS.name],
    [t.fields.email, values.email, FIELD_LIMITS.email],
    [t.fields.phone, values.phone, FIELD_LIMITS.phone],
    [t.fields.emirate, values.emirate, FIELD_LIMITS.emirate],
    [t.fields.address, values.address, FIELD_LIMITS.address],
    [t.fields.notes, values.notes, FIELD_LIMITS.notes],
  ], t.tooLong);
  if (tooLong) return { ok: false, message: tooLong, values };
  if (fulfillment === "delivery") {
    if (!values.emirate) return { ok: false, message: t.emirateRequired, values };
    if (values.address.length < 6) {
      return { ok: false, message: t.addressRequired, values };
    }
  }

  const lines = parseLines(str(formData, "items"));
  if (lines.length === 0) return { ok: false, message: t.cartEmpty, values };

  // Charged at the sale price while a store-wide sale runs, same as the shop shows.
  const sale = await getActiveSale();
  const products = (
    await prisma.product.findMany({
      where: { slug: { in: lines.map((line) => line.slug) }, status: "active" },
    })
  ).map((product) => withSale(product, sale));
  const bySlug = new Map(products.map((product) => [product.slug, product]));

  for (const line of lines) {
    const product = bySlug.get(line.slug);
    if (!product) {
      return {
        ok: false,
        message: t.itemUnavailable,
        values,
      };
    }
    if (line.qty > product.stock) {
      return {
        ok: false,
        message:
          product.stock > 0
            ? t.onlyLeft(product.stock, product.name)
            : t.justSoldOutRemove(product.name),
        values,
      };
    }
  }

  const subtotal = lines.reduce((sum, line) => sum + (bySlug.get(line.slug)?.price ?? 0) * line.qty, 0);
  const deliveryFee = deliveryFeeForStore(subtotal, fulfillment, settings);

  const appliedDiscount: { current: AppliedDiscount | null } = { current: null };
  let created;
  try {
    // The whole transaction (discount claim, stock, order) rolls back if the
    // reference clashes, so retrying with a new one is safe.
    created = await withFreshReference((reference) => prisma.$transaction(async (tx) => {
      appliedDiscount.current = null;
      if (values.discountCode) {
        const discount = await tx.discount.findUnique({ where: { code: values.discountCode } });
        if (!discount) throw new DiscountCodeError(t.codeNotFound);

        const evaluation = evaluateDiscount(discount, { subtotal, deliveryFee, fulfillment }, new Date(), t);
        if (!evaluation.ok) throw new DiscountCodeError(evaluation.message);

        const claimed = await tx.discount.updateMany({
          where: {
            id: discount.id,
            active: true,
            ...(discount.maxUses !== null ? { usedCount: { lt: discount.maxUses } } : {}),
          },
          data: { usedCount: { increment: 1 } },
        });
        if (claimed.count === 0) {
          throw new DiscountCodeError(t.codeUsedUp);
        }

        appliedDiscount.current = {
          id: discount.id,
          code: discount.code,
          type: discount.type,
          value: discount.value,
          amount: evaluation.amount,
        };
      }

      const discountAmount = appliedDiscount.current?.amount ?? 0;
      const total = Math.max(0, subtotal + deliveryFee - discountAmount);

      const order = await tx.order.create({
        data: {
          reference,
          customer: values.name,
          email: values.email,
          phone: values.phone,
          emirate: values.emirate || null,
          address: values.address || null,
          notes: values.notes || null,
          fulfillment,
          paymentMethod,
          paymentStatus: paymentStatusForMethod(paymentMethod),
          subtotal,
          deliveryFee,
          discountId: appliedDiscount.current?.id ?? null,
          discountCode: appliedDiscount.current?.code ?? null,
          discountType: appliedDiscount.current?.type ?? null,
          discountValue: appliedDiscount.current?.value ?? 0,
          discountAmount,
          total,
          status: "pending",
          holdsStock: true,
          items: {
            create: lines.map((line) => {
              const product = bySlug.get(line.slug)!;
              return {
                productId: product.id,
                name: product.name,
                price: product.price,
                costPrice: product.costPrice,
                qty: line.qty,
              };
            }),
          },
        },
        include: { items: true },
      });

      if (account) {
        // Signed in: the order belongs to the account and shows in My account.
        await tx.order.update({ where: { id: order.id }, data: { customerId: account.id, inAccount: true } });
      } else {
        const customerId = await linkCustomer(tx, {
          name: values.name,
          email: values.email,
          phone: values.phone,
          emirate: values.emirate || null,
          address: values.address || null,
        });
        if (customerId) {
          await tx.order.update({ where: { id: order.id }, data: { customerId } });
        }
      }

      for (const line of lines) {
        const product = bySlug.get(line.slug)!;

        if (product.trackUnits) {
          // Tracked devices move one by one and each gets its own ledger line.
          const item = order.items.find((entry) => entry.productId === product.id);
          if (item) {
            await attachDevicesToLine(tx, {
              product: { id: product.id, name: product.name, costPrice: product.costPrice },
              orderItemId: item.id,
              qty: line.qty,
              reference: order.reference,
              note: fulfillment === "pickup" ? "Online order · store pickup" : "Online order · delivery",
              actor: { name: values.name, email: values.email },
              requireStock: true,
            });
          }
          continue;
        }

        const updated = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: line.qty } },
          data: { stock: { decrement: line.qty } },
        });
        if (updated.count === 0) throw new OutOfStockError(product.name);

        await logStockMovement(tx, {
          productId: product.id,
          productName: product.name,
          type: "sale",
          qty: -line.qty,
          unitCost: product.costPrice,
          reference: order.reference,
          note: fulfillment === "pickup" ? "Online order · store pickup" : "Online order · delivery",
          actor: { name: values.name, email: values.email },
        });
      }

      return order;
    }));
  } catch (error) {
    if (error instanceof OutOfStockError || error instanceof InsufficientStockError) {
      return {
        ok: false,
        message: t.justSoldOut(error.productName),
        values,
      };
    }
    if (error instanceof DiscountCodeError) {
      return { ok: false, message: error.message, values };
    }
    throw error;
  }

  const discountAmount = appliedDiscount.current?.amount ?? 0;
  const total = created.total;

  // Signed in: a new delivery address goes into the address book when the
  // shopper ticks "Save this address" (always for their first one).
  if (
    account &&
    fulfillment === "delivery" &&
    values.address &&
    (formData.get("saveAddress") === "on" || !account.address)
  ) {
    await rememberCheckoutAddress(account, values.address, values.emirate).catch(() => undefined);
  }

  await logActivity({
    actor: { name: values.name, email: values.email },
    action: "order.created",
    entityType: "order",
    entityId: created.id,
    orderId: created.id,
    summary: `Order placed online — ${fulfillment === "pickup" ? "store pickup" : "delivery"}, ${paymentLabel(paymentMethod).toLowerCase()}, AED ${total.toLocaleString("en-AE")}${appliedDiscount.current ? ` · ${appliedDiscount.current.code} −AED ${discountAmount.toLocaleString("en-AE")}` : ""}`,
  });

  revalidateStorefront({
    slugs: lines.map((line) => line.slug),
    discounts: Boolean(appliedDiscount.current),
    checkout: true,
  });
  if (account) revalidatePath(locale === "ar" ? "/ar/account" : "/account", "layout");

  const placed: Omit<PlacedOrder, "receiptPath" | "receiptUrl" | "emailed"> = {
    reference: created.reference,
    customer: created.customer,
    email: created.email,
    phone: created.phone,
    emirate: created.emirate,
    address: created.address,
    notes: created.notes,
    fulfillment,
    paymentMethod,
    subtotal,
    deliveryFee,
    discountCode: appliedDiscount.current?.code ?? null,
    discountAmount,
    total,
    items: lines.map((line) => {
      const product = bySlug.get(line.slug)!;
      return { name: product.name, qty: line.qty, price: product.price };
    }),
  };
  const path = receiptPath(created.reference, locale);
  const receiptUrl = absoluteUrl(path);

  // Email the receipt after the response, so a slow mail server never holds up checkout. Only while outgoing mail is
  // set up: otherwise the page must not say "we emailed you", and nothing unsendable piles up in the email queue.
  const emailed = Boolean(placed.email) && mailConfigured();
  if (emailed) {
    after(async () => {
      const mail = receiptEmail(placed, receiptUrl, settings, locale);
      await sendOrQueueMail({ to: placed.email, ...mail });
    });
  }

  return { ok: true, order: { ...placed, receiptPath: path, receiptUrl, emailed } };
}
