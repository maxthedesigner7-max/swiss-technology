import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { ArrowRightIcon, PlusIcon, SearchIcon, TruckIcon } from "@/components/icons";
import { PurchasingTabs } from "@/components/admin/purchasing-tabs";
import { requirePermission } from "@/lib/auth";
import { containsText, prisma } from "@/lib/db";
import { formatAED, formatDate } from "@/lib/format";
import {
  OPEN_PURCHASE_ORDER_STATUSES,
  purchaseOrderProgress,
  PURCHASE_ORDER_STATUSES,
  PURCHASE_ORDER_STATUS_LABELS,
  purchaseOrderStatusLabel,
  purchaseOrderStatusStyle,
  remainingUnits,
} from "@/lib/purchasing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Purchase orders — Admin" };

const DAY_MS = 86_400_000;

type SearchParams = {
  q?: string;
  status?: string;
  supplier?: string;
  due?: string;
  ok?: string;
};

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  ...PURCHASE_ORDER_STATUSES.map((status) => ({
    key: status,
    label: PURCHASE_ORDER_STATUS_LABELS[status],
  })),
] as const;

export default async function AdminPurchaseOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission("purchasing");
  const { q, status, supplier, due, ok } = await searchParams;
  const activeStatus =
    status === "open" || PURCHASE_ORDER_STATUSES.includes(status as (typeof PURCHASE_ORDER_STATUSES)[number])
      ? status
      : "all";
  const supplierFilter = supplier ?? "";
  const dueOnly = due === "1";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today.getTime() + DAY_MS);

  const where: Prisma.PurchaseOrderWhereInput = {};
  if (activeStatus === "open") where.status = { in: OPEN_PURCHASE_ORDER_STATUSES };
  else if (activeStatus !== "all") where.status = activeStatus;
  if (supplierFilter) where.supplierId = supplierFilter;
  if (dueOnly) {
    where.status = { in: ["ordered", "partially-received"] };
    where.expectedAt = { lt: tomorrow };
  }
  if (q) {
    where.OR = [
      { reference: containsText(q) },
      { supplierName: containsText(q) },
      { notes: containsText(q) },
      { supplier: { name: containsText(q) } },
      { items: { some: { productName: containsText(q) } } },
    ];
  }

  const [orders, statusGroups, suppliers, openOrders] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      take: 200,
      include: {
        supplier: { select: { id: true, name: true, active: true } },
        items: { select: { qtyOrdered: true, qtyReceived: true } },
      },
    }),
    prisma.purchaseOrder.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.supplier.findMany({ select: { id: true, name: true, active: true }, orderBy: { name: "asc" } }),
    prisma.purchaseOrder.findMany({
      where: { status: { in: OPEN_PURCHASE_ORDER_STATUSES } },
      select: {
        status: true,
        total: true,
        expectedAt: true,
        items: { select: { qtyOrdered: true, qtyReceived: true } },
      },
      take: 1000,
    }),
  ]);

  const counts = new Map(statusGroups.map((group) => [group.status, group._count._all]));
  const totalCount = statusGroups.reduce((sum, group) => sum + group._count._all, 0);
  const openCount = OPEN_PURCHASE_ORDER_STATUSES.reduce((sum, key) => sum + (counts.get(key) ?? 0), 0);

  const unitsOnOrder = openOrders.reduce((sum, order) => sum + remainingUnits(order.items), 0);
  const valueOnOrder = openOrders
    .filter((order) => order.status === "ordered" || order.status === "partially-received")
    .reduce((sum, order) => sum + order.total, 0);
  const overdue = openOrders.filter(
    (order) =>
      (order.status === "ordered" || order.status === "partially-received") &&
      order.expectedAt !== null &&
      order.expectedAt < today,
  ).length;

  const tabs = STATUS_TABS.map((tab) => ({
    ...tab,
    count:
      tab.key === "all"
        ? totalCount
        : tab.key === "open"
          ? openCount
          : (counts.get(tab.key) ?? 0),
  }));

  function hrefFor(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    const merged = {
      q,
      status: activeStatus === "all" ? undefined : activeStatus,
      supplier: supplierFilter || undefined,
      due: dueOnly ? "1" : undefined,
      ...overrides,
    };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    return params.toString() ? `/admin/purchase-orders?${params}` : "/admin/purchase-orders";
  }

  const selectedSupplier = suppliers.find((entry) => entry.id === supplierFilter);
  const filtering = Boolean(q || activeStatus !== "all" || supplierFilter || dueOnly);

  const tiles = [
    {
      label: "Open purchase orders",
      value: `${openCount}`,
      hint: `${counts.get("draft") ?? 0} draft · ${counts.get("ordered") ?? 0} ordered`,
    },
    {
      label: "Units on order",
      value: `${unitsOnOrder}`,
      hint: "still to be received",
    },
    {
      label: "Value on order",
      value: formatAED(valueOnOrder),
      hint: "ordered and part received",
    },
    {
      label: "Overdue deliveries",
      value: `${overdue}`,
      hint: "past their expected date",
      tone: overdue > 0 ? "text-red-600" : "text-ink",
    },
  ];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Purchase orders</h1>
            <p className="mt-1 text-sm text-muted">
              {openCount} open order{openCount === 1 ? "" : "s"} · {unitsOnOrder} unit
              {unitsOnOrder === 1 ? "" : "s"} expected · {formatAED(valueOnOrder)} committed.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/purchase-orders/new" className="btn btn-primary">
              <PlusIcon className="h-4 w-4" />
              New purchase order
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {ok === "deleted" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Purchase order deleted. No stock had been received against it.
          </div>
        )}

        {dueOnly && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span>
              Showing deliveries expected today or earlier. {overdue} order{overdue === 1 ? " is" : "s are"} past the
              expected date.
            </span>
            <Link href={hrefFor({ due: undefined })} className="text-xs font-semibold hover:underline">
              Clear due filter
            </Link>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <PurchasingTabs active="purchase-orders" />
          <p className="text-xs text-faint">Receiving updates stock, weighted cost and the ledger.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className={`mt-2 text-2xl font-bold ${tile.tone ?? "text-ink"}`}>{tile.value}</p>
              <p className="mt-1 text-xs text-faint">{tile.hint}</p>
            </div>
          ))}
        </div>

        <section className="card overflow-hidden">
          <div className="flex flex-wrap gap-1 border-b border-line px-3 py-2">
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                href={hrefFor({ status: tab.key === "all" ? undefined : tab.key, due: undefined })}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeStatus === tab.key
                    ? "bg-brand/8 text-brand"
                    : "text-muted hover:bg-surface hover:text-ink"
                }`}
              >
                {tab.label}
                <span className="ml-1.5 text-[10px] text-faint">{tab.count}</span>
              </Link>
            ))}
          </div>

          <form className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                type="search"
                name="q"
                defaultValue={q ?? ""}
                className="field pl-9"
                placeholder="Search by PO, supplier, product or note…"
                aria-label="Search purchase orders"
              />
            </div>
            <select
              name="supplier"
              defaultValue={supplierFilter}
              className="field sm:w-56"
              aria-label="Supplier"
            >
              <option value="">All suppliers</option>
              {suppliers.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                  {entry.active ? "" : " (archived)"}
                </option>
              ))}
            </select>
            {activeStatus !== "all" && <input type="hidden" name="status" value={activeStatus} />}
            <label className="flex items-center gap-2 whitespace-nowrap text-xs font-medium text-ink-soft">
              <input
                type="checkbox"
                name="due"
                value="1"
                defaultChecked={dueOnly}
                className="h-4 w-4 rounded border-line accent-[#f10e0e]"
              />
              Due only
            </label>
            <button type="submit" className="btn btn-outline">
              Filter
            </button>
            {filtering && (
              <Link href="/admin/purchase-orders" className="text-xs font-medium text-muted hover:text-brand">
                Clear
              </Link>
            )}
          </form>

          {selectedSupplier && (
            <div className="border-b border-line bg-surface/50 px-5 py-2 text-xs text-muted">
              Supplier: <span className="font-semibold text-ink">{selectedSupplier.name}</span> ·{" "}
              <Link href="/admin/purchase-orders" className="text-brand hover:underline">
                remove filter
              </Link>
            </div>
          )}

          {orders.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <TruckIcon className="mx-auto h-8 w-8 text-line" />
              <p className="mt-3 text-sm font-medium text-ink">No purchase orders in this view</p>
              <p className="mt-1 text-xs text-faint">
                {filtering
                  ? "Try clearing the filters or creating a new order."
                  : "Raise your first purchase order to start tracking expected stock."}
              </p>
              <Link href="/admin/purchase-orders/new" className="btn btn-primary mt-4">
                <PlusIcon className="h-4 w-4" />
                New purchase order
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-surface/70 text-[11px] uppercase tracking-wider text-faint">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Purchase order</th>
                    <th className="px-4 py-3 font-semibold">Supplier</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Progress</th>
                    <th className="px-4 py-3 text-right font-semibold">Value</th>
                    <th className="px-4 py-3 font-semibold">Expected</th>
                    <th className="px-5 py-3 text-right font-semibold">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {orders.map((order) => {
                    const progress = purchaseOrderProgress(order.items);
                    const remaining = remainingUnits(order.items);
                    const ordered = order.items.reduce((sum, item) => sum + item.qtyOrdered, 0);
                    const isOverdue =
                      (order.status === "ordered" || order.status === "partially-received") &&
                      order.expectedAt !== null &&
                      order.expectedAt < today;
                    return (
                      <tr key={order.id} className="transition hover:bg-surface/60">
                        <td className="px-5 py-4">
                          <Link
                            href={`/admin/purchase-orders/${order.id}`}
                            className="font-mono text-xs font-semibold text-ink transition hover:text-brand"
                          >
                            {order.reference}
                          </Link>
                          <p className="mt-1 text-[11px] text-faint">{formatDate(order.createdAt)}</p>
                        </td>
                        <td className="px-4 py-4">
                          <Link
                            href={order.supplier ? `/admin/suppliers/${order.supplier.id}` : "/admin/suppliers"}
                            className="text-sm font-medium text-ink transition hover:text-brand"
                          >
                            {order.supplier?.name ?? order.supplierName}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-faint">
                            {order.items.length} line{order.items.length === 1 ? "" : "s"} · {ordered} units
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`badge ${purchaseOrderStatusStyle(order.status)}`}>
                            {purchaseOrderStatusLabel(order.status)}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface">
                              <div
                                className={`h-full rounded-full ${
                                  progress === 100 ? "bg-emerald-500" : "bg-amber-500"
                                }`}
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-[11px] text-muted">{progress}%</span>
                          </div>
                          <p className="mt-1 text-[11px] text-faint">
                            {remaining > 0 ? `${remaining} still to receive` : "All units received"}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-ink">{formatAED(order.total)}</td>
                        <td className="px-4 py-4 text-xs">
                          {order.expectedAt ? (
                            <span className={isOverdue ? "font-semibold text-red-600" : "text-muted"}>
                              {isOverdue ? "Overdue · " : ""}
                              {formatDate(order.expectedAt)}
                            </span>
                          ) : (
                            <span className="text-faint">Not set</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/admin/purchase-orders/${order.id}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition hover:border-brand/30 hover:text-brand"
                            aria-label={`Open ${order.reference}`}
                          >
                            <ArrowRightIcon />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
