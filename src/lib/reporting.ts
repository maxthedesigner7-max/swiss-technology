import { phoneKey } from "@/lib/customers";
import { categoryLabeler } from "@/lib/categories";
import { prisma } from "@/lib/db";
import {
  AGE_BUCKETS,
  ageBucketFor,
  daysOnHand,
  STOCK_MOVEMENT_LABELS,
  STOCK_MOVEMENT_TYPES,
  type StockMovementType,
} from "@/lib/inventory";
import {
  ORDER_REVENUE_STATUSES,
  PAYMENT_OPTIONS,
  RETURN_STATUSES,
  paymentLabel,
  returnStatusLabel,
  RETURN_STATUS_STYLES,
} from "@/lib/site";

const DAY_MS = 86_400_000;

export const REPORT_RANGES = [
  { key: "7", label: "7 days", days: 7 },
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
  { key: "365", label: "12 months", days: 365 },
  { key: "all", label: "All time", days: null },
] as const;

export type ReportRangeKey = (typeof REPORT_RANGES)[number]["key"] | "custom";

export type ReportWindow = {
  key: ReportRangeKey;
  label: string;
  dateLabel: string;
  start: Date | null;
  end: Date;
  previousStart: Date | null;
  previousEnd: Date | null;
  days: number | null;
  fromInput: string;
  toInput: string;
  query: string;
};

export type TrendBucket = {
  start: Date;
  end: Date;
  label: string;
  short: string;
  orders: number;
  units: number;
  revenue: number;
};

type TrendGranularity = "day" | "week" | "month" | "quarter";

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function parseDay(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  parsed.setHours(0, 0, 0, 0);
  return parsed;
}

export function dateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatRangeDay(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function rangeDateLabel(start: Date, endExclusive: Date): string {
  const lastDay = addDays(endExclusive, -1);
  if (dateInputValue(start) === dateInputValue(lastDay)) return formatRangeDay(start);
  return `${formatRangeDay(start)} – ${formatRangeDay(lastDay)}`;
}

function buildQuery(key: ReportRangeKey, start: Date | null, endExclusive: Date): string {
  const params = new URLSearchParams();
  params.set("range", key);
  if (key === "custom" && start) {
    params.set("from", dateInputValue(start));
    params.set("to", dateInputValue(addDays(endExclusive, -1)));
  }
  return params.toString();
}

export function resolveReportWindow(
  range?: string | null,
  from?: string | null,
  to?: string | null,
): ReportWindow {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const customStart = parseDay(from);
  const customEnd = parseDay(to);

  if (customStart && customEnd) {
    let start = customStart;
    let lastDay = customEnd;
    if (start > lastDay) {
      const swap = start;
      start = lastDay;
      lastDay = swap;
    }

    const endExclusive = addDays(lastDay, 1);
    const days = Math.max(1, Math.round((endExclusive.getTime() - start.getTime()) / DAY_MS));
    return {
      key: "custom",
      label: "Custom range",
      dateLabel: rangeDateLabel(start, endExclusive),
      start,
      end: endExclusive,
      previousStart: addDays(start, -days),
      previousEnd: start,
      days,
      fromInput: dateInputValue(start),
      toInput: dateInputValue(lastDay),
      query: buildQuery("custom", start, endExclusive),
    };
  }

  const preset =
    REPORT_RANGES.find((entry) => entry.key === range) ??
    REPORT_RANGES.find((entry) => entry.key === "30")!;

  if (preset.days === null) {
    return {
      key: "all",
      label: "All time",
      dateLabel: "All time",
      start: null,
      end: tomorrow,
      previousStart: null,
      previousEnd: null,
      days: null,
      fromInput: dateInputValue(addDays(today, -29)),
      toInput: dateInputValue(today),
      query: buildQuery("all", null, tomorrow),
    };
  }

  const start = addDays(today, -(preset.days - 1));
  return {
    key: preset.key,
    label: preset.label,
    dateLabel: rangeDateLabel(start, tomorrow),
    start,
    end: tomorrow,
    previousStart: addDays(start, -preset.days),
    previousEnd: start,
    days: preset.days,
    fromInput: dateInputValue(start),
    toInput: dateInputValue(today),
    query: buildQuery(preset.key, start, tomorrow),
  };
}

function isBooked(status: string): boolean {
  return (ORDER_REVENUE_STATUSES as readonly string[]).includes(status);
}

function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

function itemTotals(
  rows: { items: { qty: number; price: number; costPrice: number }[] }[],
): { revenue: number; cost: number; units: number } {
  return rows.reduce(
    (totals, row) => {
      for (const item of row.items) {
        totals.revenue += item.price * item.qty;
        totals.cost += item.costPrice * item.qty;
        totals.units += item.qty;
      }
      return totals;
    },
    { revenue: 0, cost: 0, units: 0 },
  );
}

function bucketLabel(
  granularity: TrendGranularity,
  date: Date,
  spanDays: number,
): { label: string; short: string } {
  if (granularity === "day") {
    return {
      label: formatRangeDay(date),
      short:
        spanDays <= 14
          ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
          : date.toLocaleDateString("en-GB", { day: "2-digit" }),
    };
  }
  if (granularity === "week") {
    return {
      label: formatRangeDay(date),
      short: date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
    };
  }
  if (granularity === "month") {
    const month = date.toLocaleDateString("en-GB", { month: "short" });
    return {
      label: `${month} ${date.getFullYear()}`,
      short: `${month} ${String(date.getFullYear()).slice(2)}`,
    };
  }
  const quarter = Math.floor(date.getMonth() / 3) + 1;
  return {
    label: `Q${quarter} ${date.getFullYear()}`,
    short: `Q${quarter} ${String(date.getFullYear()).slice(2)}`,
  };
}

function buildTrendBuckets(
  chartStart: Date,
  end: Date,
  spanDays: number,
): { granularity: TrendGranularity; buckets: TrendBucket[] } {
  const granularity: TrendGranularity =
    spanDays <= 31 ? "day" : spanDays <= 120 ? "week" : spanDays <= 730 ? "month" : "quarter";

  const buckets: TrendBucket[] = [];
  let cursor: Date;

  if (granularity === "month" || granularity === "quarter") {
    const monthStep = granularity === "month" ? 1 : 3;
    cursor = new Date(chartStart.getFullYear(), Math.floor(chartStart.getMonth() / monthStep) * monthStep, 1);
  } else {
    cursor = startOfDay(chartStart);
  }

  while (cursor < end) {
    const next =
      granularity === "day"
        ? addDays(cursor, 1)
        : granularity === "week"
          ? addDays(cursor, 7)
          : new Date(cursor.getFullYear(), cursor.getMonth() + (granularity === "month" ? 1 : 3), 1);
    const labels = bucketLabel(granularity, cursor, spanDays);
    buckets.push({
      start: cursor,
      end: next,
      label: labels.label,
      short: labels.short,
      orders: 0,
      units: 0,
      revenue: 0,
    });
    cursor = next;
  }

  return { granularity, buckets };
}

export async function getReportSnapshot(window: ReportWindow) {
  const categoryLabel = await categoryLabeler();
  const rangeWhere = window.start ? { createdAt: { gte: window.start, lt: window.end } } : {};
  const previousWhere =
    window.previousStart && window.previousEnd
      ? { createdAt: { gte: window.previousStart, lt: window.previousEnd } }
      : null;
  const tomorrow = addDays(startOfDay(new Date()), 1);

  const [
    orders,
    previousOrders,
    products,
    newProfiles,
    returnRows,
    stockMovementGroups,
    openPurchaseOrders,
    receivedPurchaseOrders,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { status: { not: "cancelled" }, ...rangeWhere },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        reference: true,
        customerId: true,
        customer: true,
        email: true,
        phone: true,
        createdAt: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        fulfilmentStatus: true,
        subtotal: true,
        deliveryFee: true,
        total: true,
        refundedAmount: true,
        items: {
          select: {
            productId: true,
            name: true,
            price: true,
            costPrice: true,
            qty: true,
          },
        },
      },
    }),
    previousWhere
      ? prisma.order.findMany({
          where: { status: { not: "cancelled" }, ...previousWhere },
          select: {
            status: true,
            total: true,
            items: { select: { qty: true, price: true, costPrice: true } },
          },
        })
      : Promise.resolve([]),
    prisma.product.findMany({
      orderBy: { stockedAt: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        brand: true,
        category: true,
        price: true,
        costPrice: true,
        stock: true,
        stockedAt: true,
        status: true,
        views: true,
      },
    }),
    prisma.customer.count({ where: rangeWhere }),
    prisma.orderReturn.findMany({
      where: rangeWhere,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        reason: true,
        refundAmount: true,
        createdAt: true,
        resolvedAt: true,
        order: { select: { id: true, reference: true, customer: true } },
        items: { select: { name: true, qty: true, price: true, restocked: true } },
      },
    }),
    prisma.stockMovement.groupBy({
      by: ["type"],
      where: rangeWhere,
      _sum: { qty: true },
    }),
    prisma.purchaseOrder.findMany({
      where: { status: { in: ["ordered", "partially-received"] } },
      orderBy: { expectedAt: "asc" },
      select: {
        id: true,
        reference: true,
        supplierName: true,
        status: true,
        expectedAt: true,
        total: true,
        items: { select: { qtyOrdered: true, qtyReceived: true, unitCost: true } },
      },
    }),
    prisma.purchaseOrder.findMany({
      where: {
        status: "received",
        ...(window.start
          ? { receivedAt: { gte: window.start, lt: window.end } }
          : { receivedAt: { not: null } }),
      },
      select: { total: true, receivedAt: true },
    }),
  ]);

  const bookedOrders = orders.filter((order) => isBooked(order.status));
  const previousBookedOrders = previousOrders.filter((order) => isBooked(order.status));
  const currentItems = itemTotals(bookedOrders);
  const previousItems = itemTotals(previousBookedOrders);

  const revenue = bookedOrders.reduce((sum, order) => sum + order.total, 0);
  const previousRevenue = previousBookedOrders.reduce((sum, order) => sum + order.total, 0);
  const deliveryFees = bookedOrders.reduce((sum, order) => sum + order.deliveryFee, 0);
  const profit = currentItems.revenue - currentItems.cost;
  const previousProfit = previousItems.revenue - previousItems.cost;
  const orderCount = bookedOrders.length;
  const previousOrderCount = previousBookedOrders.length;
  const aov = orderCount ? Math.round(revenue / orderCount) : 0;
  const previousAov = previousOrderCount ? Math.round(previousRevenue / previousOrderCount) : 0;
  const marginPct = currentItems.revenue > 0 ? Math.round((profit / currentItems.revenue) * 100) : 0;
  const hasComparison = window.previousStart !== null;

  const metrics = {
    revenue,
    previousRevenue,
    revenueDelta: hasComparison ? percentChange(revenue, previousRevenue) : null,
    deliveryFees,
    bookedOrders: orderCount,
    previousBookedOrders: previousOrderCount,
    ordersDelta: hasComparison ? percentChange(orderCount, previousOrderCount) : null,
    rangeOrders: orders.length,
    units: currentItems.units,
    itemRevenue: currentItems.revenue,
    cogs: currentItems.cost,
    profit,
    previousProfit,
    profitDelta: hasComparison ? percentChange(profit, previousProfit) : null,
    marginPct,
    aov,
    previousAov,
    aovDelta: hasComparison ? percentChange(aov, previousAov) : null,
  };

  const productById = new Map(products.map((product) => [product.id, product]));

  type ProductAccumulator = {
    key: string;
    productId: string | null;
    name: string;
    brand: string;
    category: string;
    categoryName: string;
    units: number;
    revenue: number;
    cost: number;
    lastSold: Date;
    orderIds: Set<string>;
  };

  const productMap = new Map<string, ProductAccumulator>();
  type CategoryAccumulator = {
    key: string;
    label: string;
    units: number;
    revenue: number;
    cost: number;
    orderIds: Set<string>;
  };
  const categoryMap = new Map<string, CategoryAccumulator>();

  for (const order of bookedOrders) {
    for (const item of order.items) {
      const product = item.productId ? productById.get(item.productId) : undefined;
      const key = item.productId ? `product:${item.productId}` : `name:${item.name.toLowerCase()}`;
      const categoryKey = product?.category ?? "other";
      const categoryName = product ? categoryLabel(product.category) : "Other / removed";

      let productRow = productMap.get(key);
      if (!productRow) {
        productRow = {
          key,
          productId: item.productId,
          name: item.name,
          brand: product?.brand ?? "—",
          category: categoryKey,
          categoryName,
          units: 0,
          revenue: 0,
          cost: 0,
          lastSold: order.createdAt,
          orderIds: new Set<string>(),
        };
        productMap.set(key, productRow);
      }
      productRow.units += item.qty;
      productRow.revenue += item.price * item.qty;
      productRow.cost += item.costPrice * item.qty;
      productRow.orderIds.add(order.id);
      if (order.createdAt > productRow.lastSold) productRow.lastSold = order.createdAt;

      let categoryRow = categoryMap.get(categoryKey);
      if (!categoryRow) {
        categoryRow = {
          key: categoryKey,
          label: categoryName,
          units: 0,
          revenue: 0,
          cost: 0,
          orderIds: new Set<string>(),
        };
        categoryMap.set(categoryKey, categoryRow);
      }
      categoryRow.units += item.qty;
      categoryRow.revenue += item.price * item.qty;
      categoryRow.cost += item.costPrice * item.qty;
      categoryRow.orderIds.add(order.id);
    }
  }

  const productRows = [...productMap.values()]
    .map((row) => {
      const product = row.productId ? productById.get(row.productId) : undefined;
      const rowProfit = row.revenue - row.cost;
      return {
        key: row.key,
        productId: row.productId,
        name: row.name,
        brand: row.brand,
        category: row.category,
        categoryName: row.categoryName,
        units: row.units,
        orders: row.orderIds.size,
        revenue: row.revenue,
        cost: row.cost,
        profit: rowProfit,
        marginPct: row.revenue > 0 ? Math.round((rowProfit / row.revenue) * 100) : 0,
        lastSold: row.lastSold,
        stock: product?.stock ?? null,
        status: product?.status ?? null,
        exists: Boolean(product),
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.units - a.units);

  const categoryRows = [...categoryMap.values()]
    .map((row) => {
      const rowProfit = row.revenue - row.cost;
      return {
        key: row.key,
        label: row.label,
        units: row.units,
        orders: row.orderIds.size,
        revenue: row.revenue,
        cost: row.cost,
        profit: rowProfit,
        marginPct: row.revenue > 0 ? Math.round((rowProfit / row.revenue) * 100) : 0,
        sharePct:
          currentItems.revenue > 0
            ? Math.round((row.revenue / currentItems.revenue) * 1000) / 10
            : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  type CustomerAccumulator = {
    key: string;
    customerId: string | null;
    name: string;
    email: string;
    phone: string;
    orders: number;
    revenue: number;
    firstOrder: Date;
    lastOrder: Date;
  };
  const customerMap = new Map<string, CustomerAccumulator>();

  for (const order of bookedOrders) {
    // Orders without a linked profile group by email, or by phone when no email was given.
    const email = order.email.trim().toLowerCase();
    const key = order.customerId ?? (email ? `email:${email}` : `phone:${phoneKey(order.phone)}`);
    let row = customerMap.get(key);
    if (!row) {
      row = {
        key,
        customerId: order.customerId,
        name: order.customer,
        email: order.email,
        phone: order.phone,
        orders: 0,
        revenue: 0,
        firstOrder: order.createdAt,
        lastOrder: order.createdAt,
      };
      customerMap.set(key, row);
    }
    row.name = order.customer;
    row.email = order.email;
    row.phone = order.phone;
    row.orders += 1;
    row.revenue += order.total;
    if (order.createdAt < row.firstOrder) row.firstOrder = order.createdAt;
    if (order.createdAt > row.lastOrder) row.lastOrder = order.createdAt;
  }

  const customerRows = [...customerMap.values()]
    .map((row) => ({
      ...row,
      aov: row.orders ? Math.round(row.revenue / row.orders) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders);

  const topFiveRevenue = customerRows.slice(0, 5).reduce((sum, row) => sum + row.revenue, 0);
  const customerSummary = {
    buyers: customerRows.length,
    repeatBuyers: customerRows.filter((row) => row.orders >= 2).length,
    newProfiles,
    guestOrders: bookedOrders.filter((order) => !order.customerId).length,
    averageValue: customerRows.length ? Math.round(revenue / customerRows.length) : 0,
    topFiveSharePct: revenue > 0 ? Math.round((topFiveRevenue / revenue) * 100) : 0,
  };

  const paymentMap = new Map<string, { method: string; label: string; orders: number; revenue: number }>();
  for (const option of PAYMENT_OPTIONS) {
    paymentMap.set(option.value, {
      method: option.value,
      label: option.label,
      orders: 0,
      revenue: 0,
    });
  }
  for (const order of bookedOrders) {
    let row = paymentMap.get(order.paymentMethod);
    if (!row) {
      row = {
        method: order.paymentMethod,
        label: paymentLabel(order.paymentMethod),
        orders: 0,
        revenue: 0,
      };
      paymentMap.set(order.paymentMethod, row);
    }
    row.orders += 1;
    row.revenue += order.total;
  }
  const paymentRows = [...paymentMap.values()]
    .map((row) => ({
      ...row,
      sharePct: revenue > 0 ? Math.round((row.revenue / revenue) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const outstanding = bookedOrders.filter(
    (order) => order.paymentStatus === "unpaid" || order.paymentStatus === "cod-pending",
  );
  const paymentSummary = {
    outstandingValue: outstanding.reduce((sum, order) => sum + order.total, 0),
    outstandingOrders: outstanding.length,
  };

  const returnStatusRows = RETURN_STATUSES.map((status) => ({
    status,
    label: returnStatusLabel(status),
    count: returnRows.filter((row) => row.status === status).length,
    style: RETURN_STATUS_STYLES[status] ?? "",
  }));

  const reasonMap = new Map<string, { reason: string; count: number; refundValue: number }>();
  for (const row of returnRows) {
    let reason = reasonMap.get(row.reason);
    if (!reason) {
      reason = { reason: row.reason, count: 0, refundValue: 0 };
      reasonMap.set(row.reason, reason);
    }
    reason.count += 1;
    reason.refundValue += row.refundAmount;
  }

  const refundedReturns = returnRows.filter((row) => row.status === "refunded");
  const returnSummary = {
    opened: returnRows.length,
    refunded: refundedReturns.length,
    refundValue: refundedReturns.reduce((sum, row) => sum + row.refundAmount, 0),
    units: returnRows
      .filter((row) => row.status !== "rejected")
      .reduce((sum, row) => sum + row.items.reduce((qty, item) => qty + item.qty, 0), 0),
    restockedUnits: returnRows.reduce(
      (sum, row) => sum + row.items.filter((item) => item.restocked).reduce((qty, item) => qty + item.qty, 0),
      0,
    ),
    returnRatePct: orders.length ? Math.round((returnRows.length / orders.length) * 1000) / 10 : 0,
    statusRows: returnStatusRows,
    reasonRows: [...reasonMap.values()].sort((a, b) => b.count - a.count || b.refundValue - a.refundValue),
  };

  const stockedProducts = products.filter((product) => product.stock > 0);
  const inventoryRows = stockedProducts
    .map((product) => {
      const days = daysOnHand(product.stockedAt);
      const bucket = ageBucketFor(days);
      const capital = product.stock * product.costPrice;
      const retail = product.stock * product.price;
      return {
        id: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        category: product.category,
        categoryName: categoryLabel(product.category),
        status: product.status,
        stock: product.stock,
        price: product.price,
        costPrice: product.costPrice,
        capital,
        retail,
        potential: retail - capital,
        stockedAt: product.stockedAt,
        days,
        ageKey: bucket.key,
        ageLabel: bucket.label,
        views: product.views,
      };
    })
    .sort((a, b) => b.capital - a.capital);

  const ageRows = AGE_BUCKETS.map((bucket) => ({
    key: bucket.key,
    label: bucket.label,
    short: bucket.short,
    bar: bucket.bar,
    tone: bucket.tone,
    units: 0,
    cost: 0,
    retail: 0,
  }));

  type InventoryCategoryRow = {
    key: string;
    label: string;
    listings: number;
    units: number;
    cost: number;
    retail: number;
    agedUnits: number;
  };
  const inventoryCategoryMap = new Map<string, InventoryCategoryRow>();

  for (const row of inventoryRows) {
    const ageRow = ageRows.find((entry) => entry.key === row.ageKey);
    if (ageRow) {
      ageRow.units += row.stock;
      ageRow.cost += row.capital;
      ageRow.retail += row.retail;
    }

    let categoryRow = inventoryCategoryMap.get(row.category);
    if (!categoryRow) {
      categoryRow = {
        key: row.category,
        label: row.categoryName,
        listings: 0,
        units: 0,
        cost: 0,
        retail: 0,
        agedUnits: 0,
      };
      inventoryCategoryMap.set(row.category, categoryRow);
    }
    categoryRow.listings += 1;
    categoryRow.units += row.stock;
    categoryRow.cost += row.capital;
    categoryRow.retail += row.retail;
    if (row.ageKey === "90+") categoryRow.agedUnits += row.stock;
  }

  const totalUnits = inventoryRows.reduce((sum, row) => sum + row.stock, 0);
  const totalCapital = inventoryRows.reduce((sum, row) => sum + row.capital, 0);
  const totalRetail = inventoryRows.reduce((sum, row) => sum + row.retail, 0);
  const staleRow = ageRows[ageRows.length - 1];
  const flowMap = new Map(
    stockMovementGroups.map((row) => [row.type, row._sum.qty ?? 0] as const),
  );

  const inventory = {
    asOf: new Date(),
    units: totalUnits,
    capital: totalCapital,
    retail: totalRetail,
    potential: totalRetail - totalCapital,
    listings: inventoryRows.length,
    soldOut: products.filter((product) => product.status === "active" && product.stock === 0).length,
    agedUnits: staleRow?.units ?? 0,
    agedCost: staleRow?.cost ?? 0,
    ageRows,
    categoryRows: [...inventoryCategoryMap.values()].sort(
      (a, b) => b.cost - a.cost || b.units - a.units,
    ),
    rows: inventoryRows,
    flowRows: STOCK_MOVEMENT_TYPES.map((type) => ({
      type,
      label: STOCK_MOVEMENT_LABELS[type as StockMovementType],
      qty: flowMap.get(type) ?? 0,
    })),
  };

  let openUnits = 0;
  let openValue = 0;
  let overdue = 0;
  for (const order of openPurchaseOrders) {
    for (const item of order.items) {
      const remaining = Math.max(0, item.qtyOrdered - item.qtyReceived);
      openUnits += remaining;
      openValue += remaining * item.unitCost;
    }
    if (order.expectedAt && order.expectedAt < tomorrow) overdue += 1;
  }

  const purchasing = {
    openOrders: openPurchaseOrders.length,
    openUnits,
    openValue,
    overdue,
    suppliers: new Set(openPurchaseOrders.map((order) => order.supplierName)).size,
    nextExpectedAt:
      openPurchaseOrders.find((order) => order.expectedAt !== null)?.expectedAt ?? null,
    receivedValue: receivedPurchaseOrders.reduce((sum, order) => sum + order.total, 0),
    receivedOrders: receivedPurchaseOrders.length,
  };

  const allTimeStart =
    window.start ??
    (orders[0]
      ? startOfDay(orders[0].createdAt)
      : addDays(startOfDay(new Date()), -29));
  const chartStart = allTimeStart < window.end ? allTimeStart : addDays(window.end, -30);
  const spanDays = Math.max(1, Math.round((window.end.getTime() - chartStart.getTime()) / DAY_MS));
  const { granularity, buckets } = buildTrendBuckets(chartStart, window.end, spanDays);

  for (const order of bookedOrders) {
    const time = order.createdAt.getTime();
    const bucket = buckets.find(
      (entry) => time >= entry.start.getTime() && time < entry.end.getTime(),
    );
    if (!bucket) continue;
    bucket.orders += 1;
    bucket.units += order.items.reduce((sum, item) => sum + item.qty, 0);
    bucket.revenue += order.total;
  }

  const bestBucket = buckets.reduce<TrendBucket | null>(
    (best, bucket) => (bucket.revenue > (best?.revenue ?? 0) ? bucket : best),
    null,
  );

  const trend = {
    start: chartStart,
    granularity,
    granularityLabel:
      granularity === "day"
        ? "Daily view"
        : granularity === "week"
          ? "Weekly view"
          : granularity === "month"
            ? "Monthly view"
            : "Quarterly view",
    days: spanDays,
    buckets,
    bestBucket,
    averagePerDay: Math.round(revenue / spanDays),
  };

  return {
    window,
    metrics,
    orders,
    productRows,
    categoryRows,
    customerRows,
    customerSummary,
    paymentRows,
    paymentSummary,
    returnRows,
    returnSummary,
    inventory,
    purchasing,
    trend,
  };
}

export type ReportSnapshot = Awaited<ReturnType<typeof getReportSnapshot>>;
