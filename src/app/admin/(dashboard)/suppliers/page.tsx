import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { ArrowRightIcon, PlusIcon, SearchIcon, StoreIcon } from "@/components/icons";
import { PurchasingTabs } from "@/components/admin/purchasing-tabs";
import { requirePermission } from "@/lib/auth";
import { containsText, prisma } from "@/lib/db";
import { formatAED, formatDate } from "@/lib/format";
import { isOpenPurchaseOrder } from "@/lib/purchasing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Suppliers — Admin" };

type SearchParams = { q?: string; status?: string; ok?: string };

export default async function AdminSuppliersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePermission("purchasing");
  const { q, status, ok } = await searchParams;
  const statusFilter = status === "active" || status === "archived" ? status : "all";

  const where: Prisma.SupplierWhereInput = {};
  if (statusFilter === "active") where.active = true;
  if (statusFilter === "archived") where.active = false;
  if (q) {
    where.OR = [
      { name: containsText(q) },
      { contactName: containsText(q) },
      { phone: containsText(q) },
      { email: containsText(q) },
    ];
  }

  const [suppliers, purchaseOrders, totalSuppliers, activeSuppliers] = await Promise.all([
    prisma.supplier.findMany({
      where,
      orderBy: [{ active: "desc" }, { name: "asc" }],
      take: 200,
    }),
    prisma.purchaseOrder.findMany({
      select: { supplierId: true, status: true, total: true, createdAt: true },
      take: 1000,
    }),
    prisma.supplier.count(),
    prisma.supplier.count({ where: { active: true } }),
  ]);

  const statsById = new Map<
    string,
    { count: number; open: number; onOrder: number; lastOrder: Date | null }
  >();
  for (const po of purchaseOrders) {
    if (!po.supplierId) continue;
    const current = statsById.get(po.supplierId) ?? { count: 0, open: 0, onOrder: 0, lastOrder: null };
    current.count += 1;
    if (isOpenPurchaseOrder(po.status)) current.open += 1;
    if (po.status === "ordered" || po.status === "partially-received") current.onOrder += po.total;
    if (!current.lastOrder || po.createdAt > current.lastOrder) current.lastOrder = po.createdAt;
    statsById.set(po.supplierId, current);
  }

  const rows = suppliers.map((supplier) => ({
    supplier,
    stats: statsById.get(supplier.id) ?? { count: 0, open: 0, onOrder: 0, lastOrder: null },
  }));

  const openOrders = purchaseOrders.filter((po) => isOpenPurchaseOrder(po.status)).length;
  const onOrderValue = purchaseOrders
    .filter((po) => po.status === "ordered" || po.status === "partially-received")
    .reduce((sum, po) => sum + po.total, 0);
  const archived = totalSuppliers - activeSuppliers;
  const filtering = Boolean(q || statusFilter !== "all");

  const tiles = [
    {
      label: "Suppliers",
      value: `${totalSuppliers}`,
      hint: `${activeSuppliers} active · ${archived} archived`,
    },
    {
      label: "Open purchase orders",
      value: `${openOrders}`,
      hint: "draft, ordered or part received",
    },
    {
      label: "Value on order",
      value: formatAED(onOrderValue),
      hint: "ordered and part received",
    },
    {
      label: "Archived",
      value: `${archived}`,
      hint: "kept for history, hidden from new POs",
    },
  ];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">Suppliers</h1>
            <p className="mt-1 text-sm text-muted">
              {suppliers.length} supplier{suppliers.length === 1 ? "" : "s"}
              {filtering ? " matching this view" : ""} · {openOrders} open purchase order
              {openOrders === 1 ? "" : "s"} · {formatAED(onOrderValue)} on order.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/suppliers/new" className="btn btn-primary">
              <PlusIcon className="h-4 w-4" />
              New supplier
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {ok === "deleted" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Supplier deleted. Purchase orders keep the supplier name and their receipt history.
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <PurchasingTabs active="suppliers" />
          <p className="text-xs text-faint">Purchase orders snapshot the supplier name for a safe delete.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className="mt-2 text-2xl font-bold text-ink">{tile.value}</p>
              <p className="mt-1 text-xs text-faint">{tile.hint}</p>
            </div>
          ))}
        </div>

        <form className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              className="field pl-9"
              placeholder="Search suppliers by name, contact, phone or email…"
              aria-label="Search suppliers"
            />
          </div>
          <select name="status" defaultValue={statusFilter} className="field sm:w-44" aria-label="Supplier status">
            <option value="all">All suppliers</option>
            <option value="active">Active only</option>
            <option value="archived">Archived only</option>
          </select>
          <button type="submit" className="btn btn-outline">
            Filter
          </button>
          {filtering && (
            <Link href="/admin/suppliers" className="text-xs font-medium text-muted hover:text-brand">
              Clear
            </Link>
          )}
        </form>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Supplier directory</h2>
              <p className="mt-0.5 text-xs text-faint">Contact, commercial terms and purchasing activity.</p>
            </div>
            <span className="text-xs text-faint">{rows.length} shown</span>
          </div>

          {rows.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <StoreIcon className="mx-auto h-8 w-8 text-line" />
              <p className="mt-3 text-sm font-medium text-ink">No suppliers in this view</p>
              <p className="mt-1 text-xs text-faint">Add your first supplier to start raising purchase orders.</p>
              <Link href="/admin/suppliers/new" className="btn btn-primary mt-4">
                <PlusIcon className="h-4 w-4" />
                Add supplier
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-surface/70 text-[11px] uppercase tracking-wider text-faint">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Supplier</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Terms</th>
                    <th className="px-4 py-3 text-right font-semibold">Open POs</th>
                    <th className="px-4 py-3 text-right font-semibold">On order</th>
                    <th className="px-4 py-3 font-semibold">Last order</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map(({ supplier, stats }) => (
                    <tr key={supplier.id} className="transition hover:bg-surface/60">
                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/suppliers/${supplier.id}`}
                          className="font-semibold text-ink transition hover:text-brand"
                        >
                          {supplier.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-faint">{supplier.contactName ?? "No contact person"}</p>
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">
                        <p>{supplier.phone ?? "—"}</p>
                        <p className="mt-0.5 max-w-[200px] truncate">{supplier.email ?? "—"}</p>
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">{supplier.paymentTerms ?? "—"}</td>
                      <td className="px-4 py-4 text-right text-xs text-muted">
                        <span className="font-semibold text-ink">{stats.open}</span> / {stats.count}
                      </td>
                      <td className="px-4 py-4 text-right text-xs font-medium text-ink">
                        {stats.onOrder > 0 ? formatAED(stats.onOrder) : "—"}
                      </td>
                      <td className="px-4 py-4 text-xs text-muted">
                        {stats.lastOrder ? formatDate(stats.lastOrder) : "—"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`badge ${
                            supplier.active
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                          }`}
                        >
                          {supplier.active ? "Active" : "Archived"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/suppliers/${supplier.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition hover:border-brand/30 hover:text-brand"
                          aria-label={`Open ${supplier.name}`}
                        >
                          <ArrowRightIcon />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
