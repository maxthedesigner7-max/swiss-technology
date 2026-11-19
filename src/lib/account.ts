import "server-only";

import type { Prisma } from "@prisma/client";
import { getActiveSale, salePrice } from "@/lib/banners";
import { accountBase, type AccountLocale } from "@/lib/customer-auth";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/format";
import { orderTracking, type TrackingStep, type TrackingStepKey } from "@/lib/order-tracking";
import { receiptPath } from "@/lib/receipt";
import { ORDER_OPEN_STATUSES } from "@/lib/site";
import { isPlaceholderSerial } from "@/lib/unit-meta";
import { addMonths, WARRANTY_MONTHS, warrantyWindow } from "@/lib/warranty";

/**
 * What a shopper sees of their own orders in My account. Only orders in the
 * account (placed while signed in, or added with reference + mobile) are
 * shown — never every order that happens to share their phone number.
 */

export type OrderFilter = "all" | "active" | "done" | "cancelled";

export function parseOrderFilter(value: unknown): OrderFilter {
  return value === "active" || value === "done" || value === "cancelled" ? value : "all";
}

const FINISHED_FULFILMENT = ["delivered", "collected"];
const PAID_STATUSES = ["paid", "partially-refunded", "refunded"];
const DAY_MS = 24 * 60 * 60 * 1000;

function filterWhere(filter: OrderFilter): Prisma.OrderWhereInput {
  switch (filter) {
    case "cancelled":
      return { status: "cancelled" };
    case "done":
      return {
        status: { not: "cancelled" },
        OR: [{ status: "completed" }, { fulfilmentStatus: { in: FINISHED_FULFILMENT } }],
      };
    case "active":
      return {
        status: { notIn: ["cancelled", "completed"] },
        fulfilmentStatus: { notIn: FINISHED_FULFILMENT },
      };
    default:
      return {};
  }
}

/**
 * A customer may cancel an order themselves until the store confirms it:
 * still open, nothing packed and nothing paid.
 */
function cancellable(order: { status: string; fulfilmentStatus: string; paymentStatus: string }): boolean {
  return (
    (ORDER_OPEN_STATUSES as readonly string[]).includes(order.status) &&
    order.fulfilmentStatus === "unfulfilled" &&
    !PAID_STATUSES.includes(order.paymentStatus)
  );
}

const ORDER_SELECT = {
  id: true,
  reference: true,
  status: true,
  fulfilmentStatus: true,
  fulfillment: true,
  paymentMethod: true,
  paymentStatus: true,
  total: true,
  refundedAmount: true,
  createdAt: true,
  items: {
    select: {
      id: true,
      name: true,
      qty: true,
      price: true,
      product: { select: { slug: true, images: true, status: true, stock: true, category: true } },
    },
  },
} satisfies Prisma.OrderSelect;

type OrderRow = Prisma.OrderGetPayload<{ select: typeof ORDER_SELECT }>;

export type AccountOrderItem = {
  id: string;
  name: string;
  qty: number;
  price: number;
  slug: string | null;
  image: string | null;
  category: string | null;
  /** Still in the shop and in stock, so "Buy again" can add it. */
  available: boolean;
  stock: number;
};

export type AccountOrder = {
  id: string;
  reference: string;
  createdAt: Date;
  total: number;
  refundedAmount: number;
  fulfillment: string;
  paymentMethod: string;
  paymentStatus: string;
  cancelled: boolean;
  finished: boolean;
  stage: TrackingStepKey;
  steps: TrackingStep[];
  /** 0–1 along the order's timeline, for the progress bar. */
  progress: number;
  /** The customer can still cancel it themselves (not yet confirmed by the store). */
  canCancel: boolean;
  /** Bank transfer chosen and not paid yet. */
  awaitingTransfer: boolean;
  items: AccountOrderItem[];
  receiptPath: string;
  /** This order's page inside My account. */
  detailPath: string;
};

function orderDetailPath(reference: string, locale: AccountLocale): string {
  return `${accountBase(locale)}/orders/${encodeURIComponent(reference)}`;
}

function toAccountOrder(
  order: Pick<
    OrderRow,
    | "id"
    | "reference"
    | "status"
    | "fulfilmentStatus"
    | "fulfillment"
    | "paymentMethod"
    | "paymentStatus"
    | "total"
    | "refundedAmount"
    | "createdAt"
  > & { items: OrderRow["items"] },
  locale: AccountLocale,
): AccountOrder {
  const tracking = orderTracking(order);
  const currentIndex = tracking.steps.findIndex((step) => step.current);
  const current = tracking.steps[currentIndex] ?? tracking.steps[0];
  const cancelled = tracking.cancelled;
  return {
    id: order.id,
    reference: order.reference,
    createdAt: order.createdAt,
    total: order.total,
    refundedAmount: order.refundedAmount,
    fulfillment: order.fulfillment,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    cancelled,
    finished: !cancelled && currentIndex === tracking.steps.length - 1,
    stage: current.key,
    steps: tracking.steps,
    progress: tracking.steps.length > 1 ? Math.max(0, currentIndex) / (tracking.steps.length - 1) : 1,
    canCancel: !cancelled && cancellable(order),
    awaitingTransfer: !cancelled && order.paymentMethod === "bank-transfer" && order.paymentStatus === "unpaid",
    items: order.items.map((item) => ({
      id: item.id,
      name: item.name,
      qty: item.qty,
      price: item.price,
      slug: item.product?.slug ?? null,
      image: parseJsonArray(item.product?.images)[0] ?? null,
      category: item.product?.category ?? null,
      available: item.product?.status === "active" && item.product.stock > 0,
      stock: item.product?.stock ?? 0,
    })),
    receiptPath: receiptPath(order.reference, locale),
    detailPath: orderDetailPath(order.reference, locale),
  };
}

function matchesSearch(order: AccountOrder, query: string): boolean {
  const q = query.toLowerCase();
  return order.reference.toLowerCase().includes(q) || order.items.some((item) => item.name.toLowerCase().includes(q));
}

export async function accountOrders(
  customerId: string,
  locale: AccountLocale,
  options: { filter?: OrderFilter; take?: number; q?: string } = {},
): Promise<AccountOrder[]> {
  const take = options.take ?? 100;
  const query = options.q?.trim().slice(0, 80) ?? "";
  const rows = await prisma.order.findMany({
    where: { customerId, inAccount: true, ...filterWhere(options.filter ?? "all") },
    orderBy: { createdAt: "desc" },
    // Searching happens here rather than in SQL: case-insensitive matching
    // differs between SQLite (dev) and PostgreSQL (production).
    take: query ? 500 : take,
    select: ORDER_SELECT,
  });
  const orders = rows.map((row) => toAccountOrder(row, locale));
  return query ? orders.filter((order) => matchesSearch(order, query)).slice(0, take) : orders;
}

export async function accountStats(customerId: string) {
  const mine = { customerId, inAccount: true };
  // Orders still inside the warranty window (see src/lib/warranty.ts).
  const warrantyStart = addMonths(new Date(), -WARRANTY_MONTHS);
  const [orders, active, spent, saved, activeWarranties] = await Promise.all([
    prisma.order.count({ where: mine }),
    prisma.order.count({ where: { ...mine, ...filterWhere("active") } }),
    prisma.order.aggregate({
      where: { ...mine, status: { in: ["confirmed", "completed"] } },
      _sum: { total: true, refundedAmount: true },
    }),
    prisma.wishlistItem.count({ where: { customerId } }),
    prisma.orderItem.count({
      where: {
        order: {
          ...mine,
          status: { in: ["confirmed", "completed"] },
          createdAt: { gte: warrantyStart },
        },
      },
    }),
  ]);
  return {
    orders,
    active,
    spent: Math.max(0, (spent._sum.total ?? 0) - (spent._sum.refundedAmount ?? 0)),
    saved,
    activeWarranties,
  };
}

export async function orderFilterCounts(customerId: string): Promise<Record<OrderFilter, number>> {
  const mine = { customerId, inAccount: true };
  const [all, active, done, cancelled] = await Promise.all(
    (["all", "active", "done", "cancelled"] as const).map((filter) =>
      prisma.order.count({ where: { ...mine, ...filterWhere(filter) } }),
    ),
  );
  return { all, active, done, cancelled };
}

// ── One order ───────────────────────────────────────────────────────────────

const DETAIL_SELECT = {
  ...ORDER_SELECT,
  customer: true,
  email: true,
  phone: true,
  emirate: true,
  address: true,
  notes: true,
  subtotal: true,
  deliveryFee: true,
  discountCode: true,
  discountAmount: true,
  carrier: true,
  trackingNumber: true,
  deliveredAt: true,
  paidAt: true,
  items: {
    select: {
      ...ORDER_SELECT.items.select,
      units: { where: { status: "sold" }, select: { serial: true } },
    },
  },
  returns: {
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      reason: true,
      notes: true,
      refundAmount: true,
      source: true,
      createdAt: true,
      resolvedAt: true,
      items: { select: { orderItemId: true, name: true, qty: true } },
    },
  },
} satisfies Prisma.OrderSelect;

export type AccountOrderLine = AccountOrderItem & {
  /** Recorded serial / IMEI numbers of the devices on this line. */
  serials: string[];
  /** Units on a return that wasn't rejected. */
  returned: number;
  /** Units that can still go on a return request. */
  returnable: number;
};

export type AccountReturn = {
  id: string;
  status: string;
  reason: string;
  notes: string | null;
  refundAmount: number;
  fromCustomer: boolean;
  createdAt: Date;
  resolvedAt: Date | null;
  items: { name: string; qty: number }[];
};

export type AccountOrderDetail = Omit<AccountOrder, "items"> & {
  customer: string;
  email: string;
  phone: string;
  emirate: string | null;
  address: string | null;
  notes: string | null;
  subtotal: number;
  deliveryFee: number;
  discountCode: string | null;
  discountAmount: number;
  carrier: string | null;
  trackingNumber: string | null;
  deliveredAt: Date | null;
  paidAt: Date | null;
  items: AccountOrderLine[];
  returns: AccountReturn[];
  /** Last day a return can be asked for online; null when it doesn't apply. */
  returnDeadline: Date | null;
  canRequestReturn: boolean;
  /** Finished and the online return window has passed. */
  returnWindowClosed: boolean;
};

/**
 * One order in the signed-in shopper's account, or null (not theirs, not in
 * their account, or no such order). `returnWindowDays` comes from the store
 * settings: 0 means online return requests are off.
 */
export async function accountOrderDetail(
  customerId: string,
  reference: string,
  locale: AccountLocale,
  returnWindowDays: number,
): Promise<AccountOrderDetail | null> {
  if (!reference || reference.length > 40) return null;
  const order = await prisma.order.findFirst({
    where: { reference, customerId, inAccount: true },
    select: DETAIL_SELECT,
  });
  if (!order) return null;

  const base = toAccountOrder(order, locale);
  const returnedQty = new Map<string, number>();
  for (const entry of order.returns) {
    if (entry.status === "rejected") continue;
    for (const line of entry.items) {
      returnedQty.set(line.orderItemId, (returnedQty.get(line.orderItemId) ?? 0) + line.qty);
    }
  }

  const items: AccountOrderLine[] = base.items.map((item, index) => {
    const returned = Math.min(item.qty, returnedQty.get(item.id) ?? 0);
    return {
      ...item,
      serials: order.items[index].units.map((unit) => unit.serial).filter((serial) => !isPlaceholderSerial(serial)),
      returned,
      returnable: Math.max(0, item.qty - returned),
    };
  });

  // The window runs from delivery / collection. Orders finished without a
  // recorded date count from when they were placed (the earlier, stricter date).
  const returnDeadline =
    returnWindowDays > 0 && base.finished
      ? new Date((order.deliveredAt ?? order.createdAt).getTime() + returnWindowDays * DAY_MS)
      : null;
  const windowOpen = Boolean(returnDeadline && returnDeadline.getTime() >= Date.now());
  const canRequestReturn = windowOpen && items.some((item) => item.returnable > 0);

  return {
    ...base,
    customer: order.customer,
    email: order.email,
    phone: order.phone,
    emirate: order.emirate,
    address: order.address,
    notes: order.notes,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    discountCode: order.discountCode,
    discountAmount: order.discountAmount,
    carrier: order.carrier,
    trackingNumber: order.trackingNumber,
    deliveredAt: order.deliveredAt,
    paidAt: order.paidAt,
    items,
    returns: order.returns.map((entry) => ({
      id: entry.id,
      status: entry.status,
      reason: entry.reason,
      notes: entry.notes,
      refundAmount: entry.refundAmount,
      fromCustomer: entry.source === "customer",
      createdAt: entry.createdAt,
      resolvedAt: entry.resolvedAt,
      items: entry.items.map((line) => ({ name: line.name, qty: line.qty })),
    })),
    returnDeadline,
    canRequestReturn,
    returnWindowClosed: Boolean(returnDeadline) && !windowOpen,
  };
}

// ── Devices ─────────────────────────────────────────────────────────────────

export type AccountDevice = {
  key: string;
  name: string;
  slug: string | null;
  image: string | null;
  category: string | null;
  qty: number;
  serials: string[];
  orderReference: string;
  orderPath: string;
  purchasedAt: Date;
  /** Delivered / collected (otherwise still on its way, or waiting to be collected). */
  received: boolean;
  pickup: boolean;
  /** Where the device stands in its warranty (up to 6 months, see src/lib/warranty.ts) */
  warrantyDaysTotal: number;
  warrantyDaysLeft: number;
  warrantyPercentLeft: number;
  isWarrantyActive: boolean;
  warrantyExpiresAt: Date;
};

/**
 * Every device the shopper bought, newest first: orders the store has
 * confirmed (not ones still waiting for confirmation or payment), without
 * cancelled orders or devices that came back on a return.
 */
export async function accountDevices(customerId: string, locale: AccountLocale): Promise<AccountDevice[]> {
  const orders = await prisma.order.findMany({
    where: { customerId, inAccount: true, status: { in: ["confirmed", "completed"] } },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      reference: true,
      status: true,
      fulfilmentStatus: true,
      fulfillment: true,
      createdAt: true,
      deliveredAt: true,
      items: {
        select: {
          id: true,
          name: true,
          qty: true,
          product: { select: { slug: true, images: true, category: true } },
          units: { where: { status: "sold" }, select: { serial: true } },
        },
      },
      returns: {
        where: { status: { in: ["received", "refunded"] } },
        select: { items: { select: { orderItemId: true, qty: true } } },
      },
    },
  });

  const devices: AccountDevice[] = [];
  for (const order of orders) {
    const back = new Map<string, number>();
    for (const entry of order.returns) {
      for (const line of entry.items) back.set(line.orderItemId, (back.get(line.orderItemId) ?? 0) + line.qty);
    }
    const tracking = orderTracking(order);
    const received = tracking.steps.at(-1)?.done ?? false;
    for (const item of order.items) {
      const qty = item.qty - (back.get(item.id) ?? 0);
      if (qty <= 0) continue;
      const purchasedAt = order.deliveredAt ?? order.createdAt;
      const warranty = warrantyWindow(purchasedAt);
      const warrantyDaysTotal = warranty.daysTotal;
      const warrantyExpiresAt = warranty.expiresAt;
      const warrantyDaysLeft = warranty.daysLeft;
      const isWarrantyActive = warranty.active;
      const warrantyPercentLeft = warranty.percentLeft;

      devices.push({
        key: item.id,
        name: item.name,
        slug: item.product?.slug ?? null,
        image: parseJsonArray(item.product?.images)[0] ?? null,
        category: item.product?.category ?? null,
        qty,
        serials: item.units.map((unit) => unit.serial).filter((serial) => !isPlaceholderSerial(serial)),
        orderReference: order.reference,
        orderPath: orderDetailPath(order.reference, locale),
        purchasedAt,
        received,
        pickup: order.fulfillment === "pickup",
        warrantyDaysTotal,
        warrantyDaysLeft,
        warrantyPercentLeft,
        isWarrantyActive,
        warrantyExpiresAt,
      });
    }
  }
  return devices;
}

// ── Addresses ───────────────────────────────────────────────────────────────

export const ADDRESS_MAX = 10;

export type AccountAddress = {
  id: string;
  label: string;
  address: string;
  emirate: string;
  isDefault: boolean;
};

/**
 * The account's saved addresses, default first. An account that saved an
 * address before the address book existed gets it added here once.
 */
export async function accountAddresses(customer: {
  id: string;
  address: string | null;
  emirate: string | null;
}): Promise<AccountAddress[]> {
  const select = { id: true, label: true, address: true, emirate: true, isDefault: true } as const;
  const rows = await prisma.customerAddress.findMany({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select,
  });
  if (rows.length === 0 && customer.address?.trim()) {
    const created = await prisma.customerAddress.create({
      data: {
        customerId: customer.id,
        address: customer.address.trim(),
        emirate: customer.emirate?.trim() ?? "",
        isDefault: true,
      },
      select,
    });
    return [created];
  }
  // Exactly one default whenever there are addresses.
  if (rows.length > 0 && !rows.some((row) => row.isDefault)) rows[0] = { ...rows[0], isDefault: true };
  return rows;
}

export type CheckoutAccountData = {
  name: string;
  phone: string;
  email: string;
  emirate: string;
  address: string;
  addresses: AccountAddress[];
};

/** What checkout fills in for a signed-in shopper: their details and saved addresses (default first). */
export async function checkoutAccountFor(
  customer: { id: string; name: string; phone: string; email: string; address: string | null; emirate: string | null } | null,
): Promise<CheckoutAccountData | null> {
  if (!customer) return null;
  const addresses = await accountAddresses(customer).catch(() => [] as AccountAddress[]);
  const main = addresses[0];
  return {
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    address: main?.address ?? customer.address ?? "",
    emirate: main?.emirate ?? customer.emirate ?? "",
    addresses,
  };
}

/**
 * Keeps exactly one default address and mirrors it to Customer.address /
 * emirate (what staff see on the customer page and older code reads).
 */
export async function syncDefaultAddress(customerId: string): Promise<void> {
  const rows = await prisma.customerAddress.findMany({
    where: { customerId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: { id: true, isDefault: true, address: true, emirate: true },
  });
  const main = rows[0] ?? null;
  const extraDefaults = rows.slice(1).filter((row) => row.isDefault).map((row) => row.id);
  if (extraDefaults.length > 0) {
    await prisma.customerAddress.updateMany({ where: { id: { in: extraDefaults } }, data: { isDefault: false } });
  }
  if (main && !main.isDefault) {
    await prisma.customerAddress.update({ where: { id: main.id }, data: { isDefault: true } });
  }
  await prisma.customer.update({
    where: { id: customerId },
    data: { address: main?.address ?? null, emirate: main?.emirate || null },
  });
}

/**
 * Adds an address typed at checkout to the address book, unless the same one
 * is already saved or the book is full. The first address becomes the default.
 */
export async function rememberCheckoutAddress(
  customer: { id: string; address: string | null; emirate: string | null },
  address: string,
  emirate: string,
): Promise<void> {
  const customerId = customer.id;
  const clean = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
  // Goes through accountAddresses so an address saved before the book existed isn't lost.
  const rows = await accountAddresses(customer);
  if (rows.length >= ADDRESS_MAX) return;
  if (rows.some((row) => clean(row.address) === clean(address) && clean(row.emirate) === clean(emirate))) return;
  await prisma.customerAddress.create({
    data: { customerId, address: address.trim(), emirate: emirate.trim(), isDefault: rows.length === 0 },
  });
  await syncDefaultAddress(customerId);
}

// ── Wishlist price drops ────────────────────────────────────────────────────

export type WishlistPriceDrop = {
  slug: string;
  name: string;
  image: string | null;
  was: number;
  now: number;
};

/** Saved devices that are in stock and cheaper now than when they were saved. */
export async function wishlistPriceDrops(customerId: string): Promise<WishlistPriceDrop[]> {
  const [items, sale] = await Promise.all([
    prisma.wishlistItem.findMany({
      where: { customerId, savedPrice: { not: null }, product: { status: "active", stock: { gt: 0 } } },
      orderBy: { createdAt: "desc" },
      select: { savedPrice: true, product: { select: { slug: true, name: true, images: true, price: true } } },
    }),
    getActiveSale(),
  ]);
  return items
    .map((item) => ({
      slug: item.product.slug,
      name: item.product.name,
      image: parseJsonArray(item.product.images)[0] ?? null,
      was: item.savedPrice ?? 0,
      now: sale ? salePrice(item.product.price, sale.percent) : item.product.price,
    }))
    .filter((drop) => drop.now < drop.was)
    .sort((a, b) => b.was - b.now - (a.was - a.now));
}
