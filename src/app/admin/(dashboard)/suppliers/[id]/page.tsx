import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/form-controls";
import {
  ArrowRightIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  PlusIcon,
  StoreIcon,
  TrashIcon,
  TruckIcon,
  WalletIcon,
} from "@/components/icons";
import { deleteSupplier } from "@/lib/actions/suppliers";
import { prisma } from "@/lib/db";
import { formatAED, formatDate, formatDateTime } from "@/lib/format";
import {
  isOpenPurchaseOrder,
  purchaseOrderProgress,
  purchaseOrderStatusLabel,
  purchaseOrderStatusStyle,
  remainingUnits,
} from "@/lib/purchasing";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Supplier — Admin" };

const ACTION_LABELS: Record<string, string> = {
  "supplier.created": "Supplier added",
  "supplier.updated": "Supplier updated",
  "supplier.deleted": "Supplier deleted",
};

export default async function SupplierDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  await requirePermission("purchasing");
  const { id } = await params;
  const { ok } = await searchParams;

  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: {
      purchaseOrders: {
        orderBy: { createdAt: "desc" },
        include: { items: { select: { qtyOrdered: true, qtyReceived: true } } },
      },
    },
  });
  if (!supplier) notFound();

  const activity = await prisma.activityEvent.findMany({
    where: { entityType: "supplier", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  const openOrders = supplier.purchaseOrders.filter((po) => isOpenPurchaseOrder(po.status));
  const onOrderValue = supplier.purchaseOrders
    .filter((po) => po.status === "ordered" || po.status === "partially-received")
    .reduce((sum, po) => sum + po.total, 0);
  const receivedValue = supplier.purchaseOrders
    .filter((po) => po.status === "received")
    .reduce((sum, po) => sum + po.total, 0);
  const receivedUnitsTotal = supplier.purchaseOrders.reduce(
    (sum, po) => sum + po.items.reduce((lineSum, item) => lineSum + item.qtyReceived, 0),
    0,
  );

  const tiles = [
    {
      label: "Purchase orders",
      value: `${supplier.purchaseOrders.length}`,
      hint: `${openOrders.length} open right now`,
    },
    {
      label: "Value on order",
      value: formatAED(onOrderValue),
      hint: "ordered and part received",
    },
    {
      label: "Received value",
      value: formatAED(receivedValue),
      hint: "fully received orders",
    },
    {
      label: "Units received",
      value: `${receivedUnitsTotal}`,
      hint: "across all purchase orders",
    },
  ];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Link href="/admin/suppliers" className="text-xs font-medium text-muted transition hover:text-brand">
              ← All suppliers
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-ink">{supplier.name}</h1>
              <span
                className={`badge ${
                  supplier.active
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                }`}
              >
                {supplier.active ? "Active" : "Archived"}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">
              {supplier.contactName ? `${supplier.contactName} · ` : ""}Supplier since {formatDate(supplier.createdAt)}
              {supplier.paymentTerms ? ` · ${supplier.paymentTerms}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {supplier.active && (
              <Link href={`/admin/purchase-orders/new?supplierId=${supplier.id}`} className="btn btn-primary">
                <PlusIcon className="h-4 w-4" />
                New purchase order
              </Link>
            )}
            <Link href={`/admin/suppliers/${supplier.id}/edit`} className="btn btn-outline">
              Edit supplier
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {ok === "created" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Supplier added. You can now raise a purchase order.
          </div>
        )}
        {ok === "updated" && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Supplier details saved.
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className="mt-2 text-2xl font-bold text-ink">{tile.value}</p>
              <p className="mt-1 text-xs text-faint">{tile.hint}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr] xl:items-start">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-ink">Purchase order history</h2>
                <p className="mt-0.5 text-xs text-faint">Every order raised with this supplier, newest first.</p>
              </div>
              <Link
                href={`/admin/purchase-orders?supplier=${supplier.id}`}
                className="text-xs font-medium text-brand hover:underline"
              >
                Filter all →
              </Link>
            </div>

            {supplier.purchaseOrders.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <TruckIcon className="mx-auto h-8 w-8 text-line" />
                <p className="mt-3 text-sm font-medium text-ink">No purchase orders yet</p>
                <p className="mt-1 text-xs text-faint">Raise the first order to start tracking expected stock.</p>
                {supplier.active ? (
                  <Link
                    href={`/admin/purchase-orders/new?supplierId=${supplier.id}`}
                    className="btn btn-primary mt-4"
                  >
                    <PlusIcon className="h-4 w-4" />
                    New purchase order
                  </Link>
                ) : (
                  <Link href={`/admin/suppliers/${supplier.id}/edit`} className="btn btn-outline mt-4">
                    Reactivate supplier
                  </Link>
                )}
              </div>
            ) : (
              <div className="divide-y divide-line">
                {supplier.purchaseOrders.map((po) => {
                  const progress = purchaseOrderProgress(po.items);
                  const remaining = remainingUnits(po.items);
                  return (
                    <Link
                      key={po.id}
                      href={`/admin/purchase-orders/${po.id}`}
                      className="block px-5 py-4 transition hover:bg-surface/60"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-ink">{po.reference}</span>
                          <span
                            className={`badge ${purchaseOrderStatusStyle(po.status)}`}
                          >
                            {purchaseOrderStatusLabel(po.status)}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-ink">{formatAED(po.total)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-faint">
                        <span>
                          {po.items.length} line{po.items.length === 1 ? "" : "s"} ·{" "}
                          {po.items.reduce((sum, item) => sum + item.qtyOrdered, 0)} units
                          {remaining > 0 ? ` · ${remaining} outstanding` : ""}
                        </span>
                        <span>
                          {po.expectedAt ? `Expected ${formatDate(po.expectedAt)}` : "No expected date"} ·{" "}
                          {formatDate(po.createdAt)}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <div className="space-y-5">
            <section className="card p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/8 text-brand">
                  <StoreIcon className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-ink">Contact</h2>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-faint">Contact person</dt>
                  <dd className="mt-0.5 text-ink-soft">{supplier.contactName ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-faint">Phone</dt>
                  <dd className="mt-0.5">
                    {supplier.phone ? (
                      <a
                        href={`tel:${supplier.phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-2 text-ink-soft transition hover:text-brand"
                      >
                        <PhoneIcon className="h-4 w-4 text-faint" />
                        {supplier.phone}
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-faint">Email</dt>
                  <dd className="mt-0.5">
                    {supplier.email ? (
                      <a
                        href={`mailto:${supplier.email}`}
                        className="inline-flex items-center gap-2 break-all text-ink-soft transition hover:text-brand"
                      >
                        <MailIcon className="h-4 w-4 shrink-0 text-faint" />
                        {supplier.email}
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-faint">Address</dt>
                  <dd className="mt-0.5 flex items-start gap-2 text-ink-soft">
                    <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
                    {supplier.address ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-faint">Payment terms</dt>
                  <dd className="mt-0.5 flex items-center gap-2 text-ink-soft">
                    <WalletIcon className="h-4 w-4 text-faint" />
                    {supplier.paymentTerms ?? "—"}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Notes</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                {supplier.notes || "No notes yet. Add lead times, minimums or account details when editing."}
              </p>
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Recent activity</h2>
              {activity.length === 0 ? (
                <p className="mt-2 text-xs text-faint">No activity recorded yet.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {activity.map((event) => (
                    <li key={event.id} className="flex gap-3 text-xs">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" />
                      <div className="min-w-0">
                        <p className="text-ink-soft">{event.summary}</p>
                        <p className="mt-0.5 text-[11px] text-faint">
                          {ACTION_LABELS[event.action] ?? event.action} · {formatDateTime(event.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card border-red-100 p-5">
              <h2 className="text-sm font-semibold text-ink">Archive or delete</h2>
              <p className="mt-1 text-xs leading-relaxed text-faint">
                Archive the supplier to keep it out of new orders. Deleting removes contact details, while purchase
                orders keep the supplier name and full receipt history.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Link href={`/admin/suppliers/${supplier.id}/edit`} className="btn btn-outline text-xs">
                  {supplier.active ? "Archive instead" : "Reactivate"}
                </Link>
                <form action={deleteSupplier}>
                  <input type="hidden" name="id" value={supplier.id} />
                  <ConfirmButton
                    message={`Delete ${supplier.name}? Purchase orders keep the supplier name, but contact details will be removed.`}
                    className="btn text-xs text-red-600 hover:bg-red-50"
                  >
                    <TrashIcon />
                    Delete supplier
                  </ConfirmButton>
                </form>
              </div>
            </section>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs text-faint">
          <span>Supplier record updated {formatDateTime(supplier.updatedAt)}.</span>
          <Link href="/admin/purchase-orders" className="inline-flex items-center gap-1 hover:text-brand">
            All purchase orders
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </>
  );
}
