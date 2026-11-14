import "server-only";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/format";
import { orderTracking, type TrackingStepKey } from "@/lib/order-tracking";
import { receiptPath } from "@/lib/receipt";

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

const ORDER_SELECT = {
  id: true,
  reference: true,
  status: true,
  fulfilmentStatus: true,
  fulfillment: true,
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
      product: { select: { slug: true, images: true, status: true, stock: true } },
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
  paymentStatus: string;
  cancelled: boolean;
  finished: boolean;
  stage: TrackingStepKey;
  /** 0–1 along the order's timeline, for the progress bar. */
  progress: number;
  items: AccountOrderItem[];
  receiptPath: string;
};

function toAccountOrder(order: OrderRow, locale: "en" | "ar"): AccountOrder {
  const tracking = orderTracking(order);
  const currentIndex = tracking.steps.findIndex((step) => step.current);
  const current = tracking.steps[currentIndex] ?? tracking.steps[0];
  return {
    id: order.id,
    reference: order.reference,
    createdAt: order.createdAt,
    total: order.total,
    refundedAmount: order.refundedAmount,
    fulfillment: order.fulfillment,
    paymentStatus: order.paymentStatus,
    cancelled: tracking.cancelled,
    finished: !tracking.cancelled && currentIndex === tracking.steps.length - 1,
    stage: current.key,
    progress: tracking.steps.length > 1 ? Math.max(0, currentIndex) / (tracking.steps.length - 1) : 1,
    items: order.items.map((item) => ({
      id: item.id,
      name: item.name,
      qty: item.qty,
      price: item.price,
      slug: item.product?.slug ?? null,
      image: parseJsonArray(item.product?.images)[0] ?? null,
      available: item.product?.status === "active" && item.product.stock > 0,
      stock: item.product?.stock ?? 0,
    })),
    receiptPath: receiptPath(order.reference, locale),
  };
}

export async function accountOrders(
  customerId: string,
  locale: "en" | "ar",
  options: { filter?: OrderFilter; take?: number } = {},
): Promise<AccountOrder[]> {
  const rows = await prisma.order.findMany({
    where: { customerId, inAccount: true, ...filterWhere(options.filter ?? "all") },
    orderBy: { createdAt: "desc" },
    take: options.take ?? 100,
    select: ORDER_SELECT,
  });
  return rows.map((row) => toAccountOrder(row, locale));
}

export async function accountStats(customerId: string) {
  const mine = { customerId, inAccount: true };
  const [orders, active, spent, saved] = await Promise.all([
    prisma.order.count({ where: mine }),
    prisma.order.count({ where: { ...mine, ...filterWhere("active") } }),
    prisma.order.aggregate({
      where: { ...mine, status: { in: ["confirmed", "completed"] } },
      _sum: { total: true, refundedAmount: true },
    }),
    prisma.wishlistItem.count({ where: { customerId } }),
  ]);
  return {
    orders,
    active,
    spent: Math.max(0, (spent._sum.total ?? 0) - (spent._sum.refundedAmount ?? 0)),
    saved,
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
