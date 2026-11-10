import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/form-controls";
import {
  CheckIcon,
  ClockIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  ReceiptIcon,
  StoreIcon,
  TrashIcon,
  TruckIcon,
  WalletIcon,
} from "@/components/icons";
import {
  cancelPurchaseOrder,
  deletePurchaseOrder,
  markPurchaseOrderOrdered,
  receivePurchaseOrder,
} from "@/lib/actions/purchase-orders";
import { prisma } from "@/lib/db";
import { formatAED, formatDate, formatDateTime } from "@/lib/format";
import {
  orderedUnits,
  purchaseOrderProgress,
  purchaseOrderStatusLabel,
  purchaseOrderStatusStyle,
  receivedUnits,
  remainingUnits,
} from "@/lib/purchasing";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Purchase order — Admin" };

const OK_MESSAGES: Record<string, string> = {
  created: "Purchase order drafted. Review the lines, then mark it ordered when it is sent to the supplier.",
  updated: "Purchase order saved. Drafts never move stock.",
  ordered: "Purchase order marked as ordered. You can now receive the delivery against it.",
  cancelled: "Purchase order cancelled. Any stock already received stays on the ledger.",
};

const ERROR_MESSAGES: Record<string, string> = {
  status: "That action is not available for this purchase order's current status.",
  empty: "Add at least one unit before receiving a delivery.",
  quantity: "A receipt cannot exceed the remaining quantity on a line.",
  product: "A product on this order no longer exists, so it cannot be received.",
  received: "This order has received stock, so it cannot be deleted. Cancel it instead.",
};

const ACTION_LABELS: Record<string, string> = {
  "purchase_order.created": "Drafted",
  "purchase_order.updated": "Edited",
  "purchase_order.ordered": "Sent to supplier",
  "purchase_order.received": "Delivery received",
  "purchase_order.cancelled": "Cancelled",
  "purchase_order.deleted": "Deleted",
};

export default async function PurchaseOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string; units?: string }>;
}) {
  await requirePermission("purchasing");
  const { id } = await params;
  const { ok, error, units: unitsParam } = await searchParams;

  const order = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
          active: true,
          contactName: true,
          phone: true,
          email: true,
          paymentTerms: true,
        },
      },
      items: {
        orderBy: { id: "asc" },
        include: { product: { select: { id: true, slug: true, stock: true, status: true } } },
      },
    },
  });
  if (!order) notFound();

  const [activity, receipts] = await Promise.all([
    prisma.activityEvent.findMany({
      where: { entityType: "purchase_order", entityId: id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.stockMovement.findMany({
      where: { type: "intake", reference: order.reference },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const totalUnits = orderedUnits(order.items);
  const received = receivedUnits(order.items);
  const remaining = remainingUnits(order.items);
  const progress = purchaseOrderProgress(order.items);
  const receivedValue = order.items.reduce(
    (sum, item) => sum + Math.min(item.qtyReceived, item.qtyOrdered) * item.unitCost,
    0,
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isOverdue =
    (order.status === "ordered" || order.status === "partially-received") &&
    order.expectedAt !== null &&
    order.expectedAt < today;
  const canReceive = order.status === "ordered" || order.status === "partially-received";
  const canDelete =
    (order.status === "draft" || order.status === "cancelled") && received === 0;
  const okMessage =
    ok === "received"
      ? `${unitsParam ?? "The"} unit${unitsParam === "1" ? "" : "s"} received against ${order.reference}. Stock, weighted cost and the ledger are updated.`
      : ok
        ? OK_MESSAGES[ok]
        : null;
  const errorMessage = error ? ERROR_MESSAGES[error] ?? "Something went wrong. Please try again." : null;

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Link
              href="/admin/purchase-orders"
              className="text-xs font-medium text-muted transition hover:text-brand"
            >
              ← All purchase orders
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-bold tracking-tight text-ink">{order.reference}</h1>
              <span
                className={`badge ${purchaseOrderStatusStyle(order.status)}`}
              >
                {purchaseOrderStatusLabel(order.status)}
              </span>
              {isOverdue && <span className="badge bg-red-50 text-red-700 ring-1 ring-red-200">Overdue</span>}
            </div>
            <p className="mt-1 text-sm text-muted">
              {order.supplier ? (
                <Link href={`/admin/suppliers/${order.supplier.id}`} className="font-medium text-ink hover:text-brand">
                  {order.supplier.name}
                </Link>
              ) : (
                <span className="font-medium text-ink">{order.supplierName}</span>
              )}{" "}
              · created {formatDateTime(order.createdAt)}
              {order.expectedAt ? ` · expected ${formatDate(order.expectedAt)}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {order.status === "draft" && (
              <>
                <Link href={`/admin/purchase-orders/${order.id}/edit`} className="btn btn-outline">
                  <PencilIcon />
                  Edit draft
                </Link>
                <form action={markPurchaseOrderOrdered}>
                  <input type="hidden" name="id" value={order.id} />
                  <ConfirmButton
                    message={`Mark ${order.reference} as ordered and send it to ${order.supplier?.name ?? order.supplierName}?`}
                    className="btn btn-primary"
                  >
                    <TruckIcon className="h-4 w-4" />
                    Mark as ordered
                  </ConfirmButton>
                </form>
              </>
            )}
            {(order.status === "ordered" || order.status === "partially-received") && (
              <form action={cancelPurchaseOrder}>
                <input type="hidden" name="id" value={order.id} />
                <ConfirmButton
                  message={`Cancel ${order.reference}? Received stock stays on the ledger; the remaining units will no longer be expected.`}
                  className="btn btn-outline text-red-600 hover:bg-red-50"
                >
                  Cancel order
                </ConfirmButton>
              </form>
            )}
            {canDelete && (
              <form action={deletePurchaseOrder}>
                <input type="hidden" name="id" value={order.id} />
                <ConfirmButton
                  message={`Delete ${order.reference}? This cannot be undone.`}
                  className="btn btn-outline text-red-600 hover:bg-red-50"
                >
                  <TrashIcon />
                  Delete
                </ConfirmButton>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {okMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {okMessage}
          </div>
        )}
        {errorMessage && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">Order value</p>
            <p className="mt-2 text-2xl font-bold text-ink">{formatAED(order.total)}</p>
            <p className="mt-1 text-xs text-faint">{formatAED(receivedValue)} received so far</p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">Units received</p>
            <p className="mt-2 text-2xl font-bold text-ink">
              {received}
              <span className="text-base font-medium text-faint"> / {totalUnits}</span>
            </p>
            <p className="mt-1 text-xs text-faint">
              {remaining} unit{remaining === 1 ? "" : "s"} still outstanding
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">Progress</p>
            <p className="mt-2 text-2xl font-bold text-ink">{progress}%</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
              <div
                className={`h-full rounded-full ${progress === 100 ? "bg-emerald-500" : "bg-amber-500"}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">Delivery</p>
            <p className={`mt-2 text-lg font-bold ${isOverdue ? "text-red-600" : "text-ink"}`}>
              {order.expectedAt ? formatDate(order.expectedAt) : "Not set"}
            </p>
            <p className="mt-1 text-xs text-faint">
              {order.receivedAt
                ? `Received ${formatDate(order.receivedAt)}`
                : order.cancelledAt
                  ? `Cancelled ${formatDate(order.cancelledAt)}`
                  : order.orderedAt
                    ? `Ordered ${formatDate(order.orderedAt)}`
                    : "Draft not sent yet"}
            </p>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr] xl:items-start">
          <div className="space-y-5">
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Order lines</h2>
                  <p className="mt-0.5 text-xs text-faint">
                    {order.items.length} line{order.items.length === 1 ? "" : "s"} · {totalUnits} units ·{" "}
                    {formatAED(order.total)}
                  </p>
                </div>
                <span className="text-xs text-faint">
                  {received} received · {remaining} remaining
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-surface/70 text-[11px] uppercase tracking-wider text-faint">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Product</th>
                      <th className="px-4 py-3 text-right font-semibold">Ordered</th>
                      <th className="px-4 py-3 text-right font-semibold">Received</th>
                      <th className="px-4 py-3 text-right font-semibold">Remaining</th>
                      <th className="px-4 py-3 text-right font-semibold">Unit cost</th>
                      <th className="px-5 py-3 text-right font-semibold">Line total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {order.items.map((item) => {
                      const lineRemaining = Math.max(0, item.qtyOrdered - item.qtyReceived);
                      return (
                        <tr key={item.id}>
                          <td className="px-5 py-4">
                            <p className="font-medium text-ink">{item.productName}</p>
                            {item.product ? (
                              <Link
                                href={`/admin/products/${item.product.id}`}
                                className="mt-0.5 inline-flex text-[11px] text-faint transition hover:text-brand"
                              >
                                {item.product.stock} on hand now · open product
                              </Link>
                            ) : (
                              <p className="mt-0.5 text-[11px] text-amber-700">Product deleted — history kept</p>
                            )}
                          </td>
                          <td className="px-4 py-4 text-right text-muted">{item.qtyOrdered}</td>
                          <td className="px-4 py-4 text-right font-medium text-ink">{item.qtyReceived}</td>
                          <td className="px-4 py-4 text-right">
                            <span className={lineRemaining > 0 ? "font-semibold text-amber-700" : "text-emerald-700"}>
                              {lineRemaining}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right text-muted">{formatAED(item.unitCost)}</td>
                          <td className="px-5 py-4 text-right font-medium text-ink">
                            {formatAED(item.unitCost * item.qtyOrdered)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t border-line bg-surface/50">
                    <tr>
                      <td colSpan={5} className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-faint">
                        Order total
                      </td>
                      <td className="px-5 py-3 text-right text-sm font-bold text-ink">{formatAED(order.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            {canReceive && (
              <section className="card overflow-hidden border-brand/20">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-brand/[0.03] px-5 py-4">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <PlusIcon className="h-4 w-4 text-brand" />
                      Receive a delivery
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      Enter what arrived. Stock, weighted cost, batch age and the ledger update on submit.
                    </p>
                  </div>
                  <span className="badge bg-white text-muted ring-1 ring-line">
                    {remaining} unit{remaining === 1 ? "" : "s"} expected
                  </span>
                </div>

                <form action={receivePurchaseOrder} className="divide-y divide-line">
                  <input type="hidden" name="id" value={order.id} />
                  {order.items.map((item) => {
                    const lineRemaining = Math.max(0, item.qtyOrdered - item.qtyReceived);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">{item.productName}</p>
                          <p className="mt-0.5 text-[11px] text-faint">
                            {item.qtyReceived} received of {item.qtyOrdered} · {formatAED(item.unitCost)} per unit
                            {item.product ? ` · ${item.product.stock} on hand` : " · product deleted"}
                          </p>
                        </div>
                        {lineRemaining === 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckIcon className="h-4 w-4" />
                            Received
                          </span>
                        ) : item.productId ? (
                          <div className="flex items-center gap-2">
                            <label className="text-xs text-faint" htmlFor={`qty_${item.id}`}>
                              Receive
                            </label>
                            <input
                              id={`qty_${item.id}`}
                              name={`qty_${item.id}`}
                              type="number"
                              min={0}
                              max={lineRemaining}
                              step={1}
                              defaultValue={lineRemaining}
                              className="field h-9 w-24 text-right"
                            />
                            <span className="text-xs text-faint">of {lineRemaining}</span>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-amber-700">Cannot receive — product deleted</span>
                        )}
                      </div>
                    );
                  })}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-surface/50 px-5 py-4">
                    <p className="text-[11px] leading-relaxed text-faint">
                      Leave a line at 0 to receive only part of the delivery. Received units cannot be un-received.
                    </p>
                    <button type="submit" className="btn btn-primary" disabled={remaining === 0}>
                      <TruckIcon className="h-4 w-4" />
                      Receive delivery
                    </button>
                  </div>
                </form>
              </section>
            )}

            {order.status === "draft" && (
              <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                This is still a draft. Mark it as ordered before receiving stock, so the timeline reflects when the
                supplier was instructed.
              </div>
            )}

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <ReceiptIcon className="h-4 w-4 text-faint" />
                    Stock receipts
                  </h2>
                  <p className="mt-0.5 text-xs text-faint">
                    Every ledger line created by receiving against this purchase order.
                  </p>
                </div>
                <span className="text-xs text-faint">{receipts.length} entr{receipts.length === 1 ? "y" : "ies"}</span>
              </div>
              {receipts.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-faint">
                  No stock has been received against this order yet.
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {receipts.map((receipt) => (
                    <div key={receipt.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{receipt.productName}</p>
                        <p className="mt-0.5 text-[11px] text-faint">
                          {formatDateTime(receipt.createdAt)} · {receipt.actorName ?? "System"}
                          {receipt.note ? ` · ${receipt.note}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-emerald-700">+{receipt.qty}</p>
                        <p className="text-[11px] text-faint">{formatAED(receipt.unitCost)} cost</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="space-y-5">
            <section className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/8 text-brand">
                    <StoreIcon className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-semibold text-ink">Supplier</h2>
                </div>
                {order.supplier && (
                  <Link
                    href={`/admin/suppliers/${order.supplier.id}`}
                    className="text-[11px] font-medium text-brand hover:underline"
                  >
                    Open record →
                  </Link>
                )}
              </div>
              <p className="mt-3 text-sm font-semibold text-ink">
                {order.supplier?.name ?? order.supplierName}
              </p>
              <dl className="mt-3 space-y-2 text-xs">
                <div>
                  <dt className="text-faint">Contact</dt>
                  <dd className="mt-0.5 text-ink-soft">{order.supplier?.contactName ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-faint">Phone</dt>
                  <dd className="mt-0.5">
                    {order.supplier?.phone ? (
                      <a
                        href={`tel:${order.supplier.phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 text-ink-soft hover:text-brand"
                      >
                        <PhoneIcon className="h-3.5 w-3.5 text-faint" />
                        {order.supplier.phone}
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-faint">Email</dt>
                  <dd className="mt-0.5">
                    {order.supplier?.email ? (
                      <a
                        href={`mailto:${order.supplier.email}`}
                        className="inline-flex items-center gap-1.5 break-all text-ink-soft hover:text-brand"
                      >
                        <MailIcon className="h-3.5 w-3.5 shrink-0 text-faint" />
                        {order.supplier.email}
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-faint">Payment terms</dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1.5 text-ink-soft">
                    <WalletIcon className="h-3.5 w-3.5 text-faint" />
                    {order.supplier?.paymentTerms ?? "—"}
                  </dd>
                </div>
              </dl>
              {!order.supplier && (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                  The supplier record was deleted. The name is kept as a snapshot.
                </p>
              )}
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Order notes</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                {order.notes || "No notes on this purchase order."}
              </p>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-faint">
                <ClockIcon className="h-3.5 w-3.5" />
                Last updated {formatDateTime(order.updatedAt)}
              </div>
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Order history</h2>
              {activity.length === 0 ? (
                <p className="mt-2 text-xs text-faint">No activity recorded yet.</p>
              ) : (
                <ol className="mt-3 space-y-3">
                  {activity.map((event) => (
                    <li key={event.id} className="flex gap-3 text-xs">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" />
                      <div className="min-w-0">
                        <p className="text-ink-soft">{event.summary}</p>
                        <p className="mt-0.5 text-[11px] text-faint">
                          {ACTION_LABELS[event.action] ?? event.action} · {formatDateTime(event.createdAt)}
                          {event.actorName ? ` · ${event.actorName}` : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
