import type { Metadata } from "next";
import Image from "@/components/image";
import Link from "next/link";
import { AreaChart } from "@/components/admin/area-chart";
import { AutoSubmitForm } from "@/components/admin/form-controls";
import {
  Avatar,
  CATEGORY_COLORS,
  DeltaBadge,
  ShareBar,
  Sparkline,
  StatusPill,
  type ShareSegment,
} from "@/components/admin/ui-kit";
import {
  ArrowRightIcon,
  BagIcon,
  BoxesIcon,
  CheckIcon,
  ClockIcon,
  CreditCardIcon,
  MessageIcon,
  PackageIcon,
  RotateCcwIcon,
  SparkleIcon,
  TagIcon,
  TrendingUpIcon,
  TruckIcon,
  WalletIcon,
} from "@/components/icons";
import { updateOrderStatus } from "@/lib/actions/orders";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/categories";
import { prisma } from "@/lib/db";
import { formatAED, formatDate, formatDateTime, parseJsonArray } from "@/lib/format";
import { getStats } from "@/lib/queries";
import { ORDER_OPEN_STATUSES, ORDER_REVENUE_STATUSES, paymentStatusLabel } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Dashboard — Admin" };

const DAY_MS = 86_400_000;
const RANGES = [
  { key: "7", label: "7 days", days: 7 },
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
  { key: "all", label: "All time", days: null },
] as const;

type Bucket = { start: Date; end: Date; label: string; short: string; orders: number; revenue: number };

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function buildBuckets(days: number | null, earliest: Date | null): Bucket[] {
  const today = startOfDay(new Date());
  let segment = 1;
  let count = days ?? 30;

  if (days === null) {
    const first = earliest ? startOfDay(new Date(earliest)) : today;
    const months = Math.max(1, Math.min(12, Math.round((today.getTime() - first.getTime()) / (DAY_MS * 30)) + 1));
    segment = 30;
    count = months;
  } else if (days > 31) {
    segment = 7;
    count = Math.ceil(days / 7);
  }

  const buckets: Bucket[] = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const end = new Date(today.getTime() - index * segment * DAY_MS + DAY_MS);
    const start = new Date(end.getTime() - segment * DAY_MS);
    buckets.push({
      start,
      end,
      label: start.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: segment >= 30 ? "2-digit" : undefined }),
      short: start.toLocaleDateString("en-GB", segment >= 28 ? { month: "short" } : { day: "2-digit" }),
      orders: 0,
      revenue: 0,
    });
  }
  return buckets;
}

function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const user = await requireAdmin();
  const { range } = await searchParams;
  const activeRange = RANGES.find((entry) => entry.key === range) ?? RANGES[1];
  const days = activeRange.days;

  const windowStart = days === null ? null : new Date(startOfDay(new Date()).getTime() - (days - 1) * DAY_MS);
  const previousStart =
    days === null || !windowStart ? null : new Date(windowStart.getTime() - days * DAY_MS);

  const stats = await getStats();
  const earliestOrder = days === null ? await prisma.order.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }) : null;

  const staleBefore = new Date();
  staleBefore.setDate(staleBefore.getDate() - 1);

  const agedBefore = new Date();
  agedBefore.setHours(0, 0, 0, 0);
  agedBefore.setDate(agedBefore.getDate() - 90);

  const tomorrow = new Date();
  tomorrow.setHours(0, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const rangeFilter = windowStart ? { gte: windowStart } : undefined;
  const previousFilter = previousStart && windowStart ? { gte: previousStart, lt: windowStart } : undefined;

  const [
    recentOrders,
    openOrders,
    recentMessages,
    lowStock,
    rangeOrders,
    previousOrders,
    topItems,
    activity,
    pendingCount,
    staleReservations,
    unfulfilledConfirmed,
    codPending,
    outOfStock,
    agedStock,
    openReturns,
    purchaseOrdersDue,
  ] = await Promise.all([
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { items: true } }),
    prisma.order.findMany({
      where: { status: { in: [...ORDER_OPEN_STATUSES] } },
      orderBy: { createdAt: "asc" },
      take: 5,
      include: { items: true },
    }),
    prisma.message.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.product.findMany({ where: { status: "active", stock: { lte: 1 } }, orderBy: { stock: "asc" }, take: 5 }),
    prisma.order.findMany({
      where: { status: { not: "cancelled" }, ...(rangeFilter ? { createdAt: rangeFilter } : {}) },
      select: {
        createdAt: true,
        total: true,
        status: true,
        items: { select: { qty: true, price: true, costPrice: true, productId: true } },
      },
    }),
    previousFilter
      ? prisma.order.findMany({
          where: { status: { not: "cancelled" }, createdAt: previousFilter },
          select: {
            createdAt: true,
            total: true,
            status: true,
            items: { select: { qty: true, price: true, costPrice: true, productId: true } },
          },
        })
      : Promise.resolve([]),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        productId: { not: null },
        order: { status: { not: "cancelled" }, ...(rangeFilter ? { createdAt: rangeFilter } : {}) },
      },
      _sum: { qty: true },
      orderBy: { _sum: { qty: "desc" } },
      take: 5,
    }),
    prisma.activityEvent.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.order.count({
      where: { status: "reserved", createdAt: { lt: staleBefore } },
    }),
    prisma.order.count({ where: { status: "confirmed", fulfilmentStatus: "unfulfilled" } }),
    prisma.order.count({ where: { paymentStatus: "cod-pending", status: { not: "cancelled" } } }),
    prisma.product.count({ where: { status: "active", stock: 0 } }),
    prisma.product.aggregate({
      where: { stock: { gt: 0 }, stockedAt: { lt: agedBefore } },
      _sum: { stock: true },
    }),
    prisma.orderReturn.findMany({
      where: { status: "requested" },
      orderBy: { createdAt: "asc" },
      take: 3,
      include: { order: { select: { id: true, reference: true, customer: true } }, items: true },
    }),
    prisma.purchaseOrder.count({
      where: {
        status: { in: ["ordered", "partially-received"] },
        expectedAt: { lt: tomorrow },
      },
    }),
  ]);

  // Products referenced by the best sellers and by this window's order lines
  // (for photos and the sales-by-category split), fetched in one go.
  const productIds = [
    ...new Set([
      ...topItems.map((row) => row.productId),
      ...rangeOrders.flatMap((order) => order.items.map((item) => item.productId)),
    ]),
  ].filter((id): id is string => Boolean(id));
  const linkedProducts = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true, price: true, category: true, images: true },
      })
    : [];
  const topProductById = new Map(linkedProducts.map((product) => [product.id, product]));

  /* KPIs for the selected window ---------------------------------- */
  const isBooked = (status: string) =>
    ORDER_REVENUE_STATUSES.includes(status as (typeof ORDER_REVENUE_STATUSES)[number]);
  const booked = <T extends { status: string }>(rows: T[]): T[] => rows.filter((row) => isBooked(row.status));

  const bookedOrders = booked(rangeOrders);
  const previousBookedOrders = booked(previousOrders);

  const itemTotals = (rows: typeof rangeOrders) =>
    rows.reduce(
      (totals, row) => {
        for (const item of row.items) {
          totals.revenue += item.price * item.qty;
          totals.cost += item.costPrice * item.qty;
        }
        return totals;
      },
      { revenue: 0, cost: 0 },
    );

  const revenue = bookedOrders.reduce((sum, row) => sum + row.total, 0);
  const previousRevenue = previousBookedOrders.reduce((sum, row) => sum + row.total, 0);
  const orderCount = rangeOrders.length;
  const previousOrderCount = previousOrders.length;
  const units = rangeOrders.reduce((sum, row) => sum + row.items.reduce((qty, item) => qty + item.qty, 0), 0);

  const currentItems = itemTotals(bookedOrders);
  const previousItems = itemTotals(previousBookedOrders);
  const profit = currentItems.revenue - currentItems.cost;
  const previousProfit = previousItems.revenue - previousItems.cost;
  const marginPct = currentItems.revenue > 0 ? Math.round((profit / currentItems.revenue) * 100) : 0;

  // Booked revenue over the booked orders that produced it — pending and
  // reserved orders add no revenue, so counting them would drag the average down.
  const aov = bookedOrders.length ? Math.round(revenue / bookedOrders.length) : 0;
  const previousAov = previousBookedOrders.length
    ? Math.round(previousRevenue / previousBookedOrders.length)
    : 0;

  const revenueDelta = previousFilter ? percentChange(revenue, previousRevenue) : null;
  const ordersDelta = previousFilter ? percentChange(orderCount, previousOrderCount) : null;
  const aovDelta = previousFilter ? percentChange(aov, previousAov) : null;
  const profitDelta = previousFilter ? percentChange(profit, previousProfit) : null;

  // Revenue, average order and margin are Reports-level figures; staff without
  // Reports access see order and unit counts instead.
  const showMoney = user.permissions.includes("reports");

  /* Chart buckets (also feed the card sparklines) ------------------ */
  const buckets = buildBuckets(days, earliestOrder?.createdAt ?? null);
  for (const order of rangeOrders) {
    const time = new Date(order.createdAt).getTime();
    const bucket = buckets.find((entry) => time >= entry.start.getTime() && time < entry.end.getTime());
    if (!bucket) continue;
    bucket.orders += 1;
    // Same rule as the "Booked revenue" card, so the two figures agree.
    if (isBooked(order.status)) bucket.revenue += order.total;
  }
  const windowOrders = buckets.reduce((sum, bucket) => sum + bucket.orders, 0);
  const windowRevenue = buckets.reduce((sum, bucket) => sum + bucket.revenue, 0);

  type Card = {
    label: string;
    value: string;
    hint: string;
    delta: number | null;
    icon: React.ComponentType<{ className?: string }>;
    spark?: number[];
    meter?: number;
  };

  const ordersCard: Card = {
    label: "Orders",
    value: `${orderCount}`,
    hint: `${stats.open} open right now`,
    delta: ordersDelta,
    icon: PackageIcon,
    spark: buckets.map((bucket) => bucket.orders),
  };

  const cards: Card[] = showMoney
    ? [
        {
          label: "Booked revenue",
          value: formatAED(revenue),
          hint: "Confirmed + completed in range",
          delta: revenueDelta,
          icon: TagIcon,
          spark: buckets.map((bucket) => bucket.revenue),
        },
        ordersCard,
        {
          label: "Average order",
          value: formatAED(aov),
          hint: "Booked revenue ÷ booked orders",
          delta: aovDelta,
          icon: TrendingUpIcon,
        },
        {
          label: "Gross margin",
          value: formatAED(profit),
          hint: `${marginPct}% of item revenue · ${units} units`,
          delta: profitDelta,
          icon: WalletIcon,
          meter: marginPct,
        },
      ]
    : [
        ordersCard,
        { label: "Units sold", value: `${units}`, hint: "Across all orders in range", delta: null, icon: BoxesIcon },
      ];

  /* Sales by category ---------------------------------------------- */
  // Booked item revenue per category (units for staff without Reports access),
  // in the fixed category order so each category keeps its colour.
  const categories = await getCategories();
  const knownCategories = new Set<string>(categories.map((category) => category.key));
  const categoryTotals = new Map<string, number>();
  for (const order of showMoney ? bookedOrders : rangeOrders) {
    for (const item of order.items) {
      const category = item.productId ? topProductById.get(item.productId)?.category : undefined;
      const key = category && knownCategories.has(category) ? category : "other";
      categoryTotals.set(key, (categoryTotals.get(key) ?? 0) + (showMoney ? item.price * item.qty : item.qty));
    }
  }
  const categorySegments: ShareSegment[] = [
    ...categories.map((category, index) => ({
      key: category.key,
      label: category.name,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    })),
    { key: "other", label: "Other or removed", color: "#8a8d94" },
  ].map((segment) => {
    const value = categoryTotals.get(segment.key) ?? 0;
    return { ...segment, value, display: showMoney ? formatAED(value) : `${value} unit${value === 1 ? "" : "s"}` };
  });

  /* Task queue ----------------------------------------------------- */
  const tasks = [
    {
      count: pendingCount,
      label: "orders awaiting confirmation",
      labelOne: "order awaiting confirmation",
      href: "/admin/orders?status=pending",
      icon: PackageIcon,
      tone: "text-brand bg-brand/8",
    },
    {
      count: staleReservations,
      label: "reservations older than a day",
      labelOne: "reservation older than a day",
      href: "/admin/orders?status=reserved",
      icon: ClockIcon,
      tone: "text-amber-700 bg-amber-50",
    },
    {
      count: unfulfilledConfirmed,
      label: "confirmed orders not yet packed",
      labelOne: "confirmed order not yet packed",
      href: "/admin/orders?status=confirmed&fulfilment=unfulfilled",
      icon: PackageIcon,
      tone: "text-sky-700 bg-sky-50",
    },
    {
      count: codPending,
      label: "cash-on-delivery payments to collect",
      labelOne: "cash-on-delivery payment to collect",
      href: "/admin/orders?payment=cod-pending",
      icon: CreditCardIcon,
      tone: "text-violet-700 bg-violet-50",
    },
    {
      count: stats.unread,
      label: "unread messages",
      labelOne: "unread message",
      href: "/admin/messages",
      icon: MessageIcon,
      tone: "text-ink-soft bg-surface",
    },
    {
      count: outOfStock,
      label: "live products out of stock",
      labelOne: "live product out of stock",
      href: "/admin/products?status=active&stock=out",
      icon: BagIcon,
      tone: "text-red-700 bg-red-50",
    },
    {
      count: agedStock._sum.stock ?? 0,
      label: "units aged 90+ days holding cash",
      labelOne: "unit aged 90+ days holding cash",
      href: "/admin/inventory?age=90%2B",
      icon: BoxesIcon,
      tone: "text-orange-700 bg-orange-50",
    },
    {
      count: purchaseOrdersDue,
      label: "purchase orders due or overdue",
      labelOne: "purchase order due or overdue",
      href: "/admin/purchase-orders?due=1",
      icon: TruckIcon,
      tone: "text-amber-700 bg-amber-50",
    },
  ].filter((task) => task.count > 0);

  /* Greeting ------------------------------------------------------- */
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const todayLabel = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const attention = tasks.length + (openReturns.length > 0 ? 1 : 0);

  return (
    <>
      <div className="relative overflow-hidden border-b border-line bg-white">
        <div className="pointer-events-none absolute -end-24 -top-24 h-64 w-64 rounded-full bg-brand/[0.06] blur-3xl" />
        <div className="relative flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
          <div className="animate-rise">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-faint">{todayLabel}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {greeting}, {user.name}
            </h1>
            <p className="mt-1 text-sm text-muted">
              {attention > 0 ? (
                <>
                  <span className="font-semibold text-brand">
                    {attention} thing{attention === 1 ? "" : "s"}
                  </span>{" "}
                  need{attention === 1 ? "s" : ""} your attention ·{" "}
                </>
              ) : (
                "All caught up · "
              )}
              {activeRange.days === null ? "everything since your first order" : `the last ${activeRange.label}`},{" "}
              {windowOrders} order{windowOrders === 1 ? "" : "s"}.
            </p>
          </div>

          <div className="flex gap-1 self-start rounded-xl border border-line bg-surface/60 p-1 sm:self-auto">
            {RANGES.map((entry) => {
              const active = entry.key === activeRange.key;
              return (
                <Link
                  key={entry.key}
                  href={entry.key === "30" ? "/admin" : `/admin?range=${entry.key}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active ? "bg-ink text-white shadow-sm" : "text-muted hover:text-ink"
                  }`}
                >
                  {entry.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Below xl everything stacks with "Needs your action" first (order-first);
            from xl the cards span the top row and the task list sits beside the chart. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className={`grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-2 ${cards.length === 4 ? "xl:grid-cols-4" : ""}`}>
            {cards.map((card, index) => (
              <div
                key={card.label}
                className="card animate-rise group min-w-0 p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.45)] sm:p-5"
                style={{ "--delay": `${index * 70}ms` } as React.CSSProperties}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-faint">{card.label}</p>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_8px_18px_-10px_rgba(241,14,14,0.9)]">
                    <card.icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-xl font-bold tracking-tight text-ink sm:text-2xl">{card.value}</p>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    {card.delta !== null ? (
                      <p className="flex flex-wrap items-center gap-1.5">
                        <DeltaBadge value={card.delta} />
                        <span className="text-[11px] text-faint">vs previous</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-faint">{card.hint}</p>
                    )}
                  </div>
                  {card.spark && <Sparkline values={card.spark} />}
                </div>
                {card.meter !== undefined && (
                  <div className="mt-3">
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-surface"
                      role="meter"
                      aria-label="Margin"
                      aria-valuenow={card.meter}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div className="animate-grow h-full rounded-full bg-brand" style={{ width: `${Math.max(0, Math.min(100, card.meter))}%` }} />
                    </div>
                    <p className="mt-1.5 text-[11px] text-faint">{card.hint}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <section className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">{showMoney ? "Booked revenue" : "Orders"}</h2>
                  <p className="mt-0.5 text-xs text-faint">
                    {windowOrders} order{windowOrders === 1 ? "" : "s"}
                    {showMoney && ` · ${formatAED(windowRevenue)} booked`}
                  </p>
                </div>
                {showMoney && <p className="text-lg font-bold tracking-tight text-ink">{formatAED(windowRevenue)}</p>}
              </div>
              <div className="mt-4">
                <AreaChart
                  format={showMoney ? "aed" : "count"}
                  ariaLabel={showMoney ? `Booked revenue, ${activeRange.label}` : `Orders, ${activeRange.label}`}
                  points={buckets.map((bucket) => ({
                    label: bucket.label,
                    short: bucket.short,
                    value: showMoney ? bucket.revenue : bucket.orders,
                    detail: showMoney ? `${bucket.orders} order${bucket.orders === 1 ? "" : "s"}` : undefined,
                  }))}
                />
              </div>
            </section>

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Recent orders</h2>
                <Link href="/admin/orders" className="group flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                  All orders <ArrowRightIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">No orders yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {recentOrders.map((order) => (
                    <li key={order.id}>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="flex items-center gap-3 px-5 py-3 transition hover:bg-surface/60"
                      >
                        <Avatar name={order.customer} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">
                            {order.customer} <span className="font-mono text-xs font-medium text-faint">· {order.reference}</span>
                          </p>
                          <p className="truncate text-xs text-muted">
                            {order.items.map((item) => item.name).join(", ") || "—"}
                          </p>
                        </div>
                        <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                          <StatusPill status={order.status} />
                          <StatusPill status={order.paymentStatus} label={paymentStatusLabel(order.paymentStatus)} />
                        </div>
                        <p className="w-24 shrink-0 text-end text-sm font-bold text-ink">{formatAED(order.total)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="card order-first overflow-hidden xl:order-none">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Needs your action</h2>
              {attention > 0 && (
                <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">{attention}</span>
              )}
            </div>

            {tasks.length === 0 && openOrders.length === 0 && openReturns.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckIcon className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-semibold text-ink">All caught up</p>
                <p className="mt-0.5 text-xs text-muted">New orders and messages will show up here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {tasks.map((task) => (
                  <li key={task.label}>
                    <Link href={task.href} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-surface/70">
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${task.tone}`}>
                        <task.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 text-sm text-ink-soft">
                        <span className="font-bold text-ink">{task.count}</span> {task.count === 1 ? task.labelOne : task.label}
                      </span>
                      <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-brand" />
                    </Link>
                  </li>
                ))}

                {openReturns.length > 0 && (
                  <li className="px-5 py-3">
                    <Link href="/admin/orders?returns=requested" className="group flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700">
                        <RotateCcwIcon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 text-sm text-ink-soft">
                        <span className="font-bold text-ink">{openReturns.length}</span> return
                        {openReturns.length === 1 ? "" : "s"} awaiting inspection
                      </span>
                      <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-brand" />
                    </Link>
                    <ul className="mt-2 space-y-1 ps-12">
                      {openReturns.map((entry) => (
                        <li key={entry.id}>
                          <Link
                            href={`/admin/orders/${entry.order.id}`}
                            className="text-xs font-semibold text-brand hover:underline"
                          >
                            {entry.order.reference} · {entry.items.map((item) => `${item.name} ×${item.qty}`).join(", ")}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                )}
              </ul>
            )}

            {openOrders.length > 0 && (
              <div className="border-t border-line bg-surface/40 px-5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">Quick confirm</p>
                <ul className="mt-2 space-y-2">
                  {openOrders.map((order) => (
                    <li key={order.id} className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={order.customer} size="sm" />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="block truncate text-sm font-semibold text-ink transition hover:text-brand"
                          >
                            {order.reference} · {order.customer}
                          </Link>
                          <p className="text-[11px] text-faint">
                            {formatDate(order.createdAt)} · {formatAED(order.total)}
                          </p>
                        </div>
                      </div>
                      <AutoSubmitForm action={updateOrderStatus} className="shrink-0">
                        <input type="hidden" name="id" value={order.id} />
                        <input type="hidden" name="status" value="confirmed" />
                        <button
                          type="submit"
                          className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink-soft transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          Confirm
                        </button>
                      </AutoSubmitForm>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <SparkleIcon className="h-4 w-4 text-muted" />
                  Recent activity
                </h2>
                <Link href="/admin/activity" className="text-xs font-semibold text-brand hover:underline">
                  View all
                </Link>
              </div>
              {activity.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">Nothing logged yet.</p>
              ) : (
                <ol className="px-5 py-4">
                  {activity.map((event, index) => (
                    <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
                      {index !== activity.length - 1 && (
                        <span className="absolute start-[13px] top-8 h-[calc(100%-1.5rem)] w-px bg-line" aria-hidden="true" />
                      )}
                      <Avatar name={event.actorName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm text-ink-soft">{event.summary}</p>
                        <p className="mt-0.5 text-[11px] text-faint">
                          {event.actorName} · {formatDateTime(event.createdAt)}
                          {event.orderId && (
                            <>
                              {" · "}
                              <Link href={`/admin/orders/${event.orderId}`} className="font-semibold text-brand hover:underline">
                                Open order
                              </Link>
                            </>
                          )}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Sales by category</h2>
              <p className="mt-0.5 text-xs text-faint">
                {showMoney ? "Booked item revenue" : "Units ordered"} ·{" "}
                {activeRange.days === null ? "all time" : `last ${activeRange.label}`}
              </p>
              <div className="mt-4">
                <ShareBar segments={categorySegments} emptyLabel="No sales in this period yet." />
              </div>
            </section>

            <section className="card overflow-hidden">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Best sellers</h2>
                <p className="mt-0.5 text-xs text-faint">
                  {activeRange.days === null ? "All time" : `Last ${activeRange.label}`}
                </p>
              </div>
              {topItems.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">No sales recorded yet.</p>
              ) : (
                <ol className="divide-y divide-line">
                  {topItems.map((row, index) => {
                    const product = row.productId ? topProductById.get(row.productId) : undefined;
                    const image = product ? parseJsonArray(product.images)[0] : undefined;
                    const sold = row._sum.qty ?? 0;
                    const best = topItems[0]?._sum.qty ?? 1;
                    return (
                      <li key={row.productId} className="flex items-center gap-3 px-5 py-3">
                        <span className="w-4 shrink-0 text-xs font-bold text-faint">{index + 1}</span>
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                          {image && <Image src={image} alt="" fill sizes="40px" className="object-cover" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          {product ? (
                            <Link href={`/admin/products/${product.id}`} className="block truncate text-sm font-medium text-ink hover:text-brand">
                              {product.name}
                            </Link>
                          ) : (
                            <p className="truncate text-sm text-muted">Removed product</p>
                          )}
                          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface">
                            <div className="h-full rounded-full bg-brand/70" style={{ width: `${Math.round((sold / best) * 100)}%` }} />
                          </div>
                        </div>
                        <span className="shrink-0 text-xs text-muted">
                          <span className="font-bold text-ink">{sold}</span> sold
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Low stock</h2>
                <Link href="/admin/inventory" className="text-xs font-semibold text-brand hover:underline">
                  Inventory
                </Link>
              </div>
              {lowStock.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">Everything is well stocked.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {lowStock.map((product) => {
                    const image = parseJsonArray(product.images)[0];
                    return (
                      <li key={product.id}>
                        <Link href={`/admin/products/${product.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-surface/60">
                          <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface">
                            {image && <Image src={image} alt="" fill sizes="40px" className="object-cover" />}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm text-ink">{product.name}</span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              product.stock === 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {product.stock === 0 ? "Sold out" : `${product.stock} left`}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Latest messages</h2>
                <Link href="/admin/messages" className="group flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                  Inbox <ArrowRightIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </Link>
              </div>
              {recentMessages.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">Nothing new.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {recentMessages.map((message) => (
                    <li key={message.id} className="flex gap-3 px-5 py-3.5">
                      <Avatar name={message.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate text-sm font-semibold text-ink">{message.name}</p>
                          {!message.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted">{message.subject ?? message.body}</p>
                        <p className="mt-0.5 text-[11px] text-faint">{formatDate(message.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
