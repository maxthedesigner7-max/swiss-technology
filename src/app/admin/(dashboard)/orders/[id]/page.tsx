import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoSubmitForm, ConfirmButton, OrderStatusForm } from "@/components/admin/form-controls";
import { OrderItemsCard } from "@/components/admin/order-items-card";
import { OrderProgress } from "@/components/admin/order-progress";
import { OrderMessageCard } from "@/components/admin/order-message-card";
import { PrintButton } from "@/components/admin/print-button";
import { getActiveSession } from "@/lib/auth";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CreditCardIcon,
  ExternalLinkIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  ReceiptIcon,
  RotateCcwIcon,
  StoreIcon,
  TrashIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/icons";
import {
  addOrderNote,
  createReturn,
  deleteOrder,
  updateFulfilment,
  updateOrderStatus,
  updatePaymentStatus,
  updateReturnStatus,
} from "@/lib/actions/orders";
import { prisma } from "@/lib/db";
import { absoluteUrl, receiptPath } from "@/lib/receipt";
import { formatAED, formatDateTime } from "@/lib/format";
import { getStoreSettings } from "@/lib/settings";
import { vatBreakdownAtRate, vatRatePercent } from "@/lib/store-config";
import {
  CARRIERS,
  FULFILMENT_STATUSES,
  FULFILMENT_STATUS_LABELS,
  FULFILMENT_STATUS_STYLES,
  fulfillmentLabel,
  ORDER_STATUSES,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_STYLES,
  paymentLabel,
  paymentStatusLabel,
  RETURN_REASONS,
  RETURN_STATUS_STYLES,
  returnStatusLabel,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Order details — Admin" };

const ACTION_LABELS: Record<string, string> = {
  "order.created": "Order placed",
  "order.status": "Status",
  "order.payment": "Payment",
  "order.fulfilment": "Fulfilment",
  "order.note": "Note",
  "order.edited": "Order edited",
  "return.created": "Return",
  "return.received": "Return",
  "return.refunded": "Refund",
  "return.rejected": "Return",
};

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isOwner = (await getActiveSession())?.role === "owner";

  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, slug: true, trackUnits: true } },
            units: { select: { id: true, serial: true, status: true } },
          },
        },
        returns: { include: { items: true }, orderBy: { createdAt: "desc" } },
        activity: { orderBy: { createdAt: "desc" } },
      },
    }),
    getStoreSettings(),
  ]);

  if (!order) notFound();

  // Units still returnable per line: bought minus every return that wasn't rejected.
  const returnedQty = new Map<string, number>();
  for (const entry of order.returns) {
    if (entry.status === "rejected") continue;
    for (const line of entry.items) {
      returnedQty.set(line.orderItemId, (returnedQty.get(line.orderItemId) ?? 0) + line.qty);
    }
  }
  const returnableQty = (item: { id: string; qty: number }) =>
    Math.max(0, item.qty - (returnedQty.get(item.id) ?? 0));

  const subtotal = order.subtotal || order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cogs = order.items.reduce((sum, item) => sum + item.costPrice * item.qty, 0);
  const grossProfit = subtotal - cogs;
  const grossPct = subtotal > 0 ? Math.round((grossProfit / subtotal) * 100) : 0;
  const hasCost = order.items.some((item) => item.costPrice > 0);
  const customerWhatsApp = `https://wa.me/${order.phone.replace(/\D/g, "")}`;
  const mapsQuery = encodeURIComponent([order.address, order.emirate, settings.country].filter(Boolean).join(", "));
  const vat = vatBreakdownAtRate(order.total, settings.vatRate);
  const vatLabel = vatRatePercent(settings.vatRate);
  const openReturns = order.returns.filter((entry) => entry.status === "requested").length;

  const steps = [
    {
      done: order.status === "confirmed" || order.status === "completed",
      label: "Confirm the order with the customer",
    },
    {
      done: order.paymentStatus === "paid" || order.paymentStatus === "refunded",
      label:
        order.paymentStatus === "cod-pending"
          ? "Collect cash on delivery"
          : `Collect payment (${paymentLabel(order.paymentMethod)})`,
    },
    {
      done: order.fulfilmentStatus === "delivered" || order.fulfilmentStatus === "collected",
      label: order.fulfillment === "pickup" ? "Hand over in store" : "Deliver to the customer",
    },
    { done: order.status === "completed", label: "Mark the order completed" },
  ];

  return (
    <>
      <div className="border-b border-line bg-white print:hidden">
        <div className="flex flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Link href="/admin/orders" className="text-xs font-medium text-muted transition hover:text-brand">
              ← All orders
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-bold tracking-tight text-ink">{order.reference}</h1>
              <span className={`badge capitalize ${ORDER_STATUS_STYLES[order.status] ?? ""}`}>{order.status}</span>
              <span className={`badge ${PAYMENT_STATUS_STYLES[order.paymentStatus] ?? ""}`}>
                {paymentStatusLabel(order.paymentStatus)}
              </span>
              <span className={`badge ${FULFILMENT_STATUS_STYLES[order.fulfilmentStatus] ?? ""}`}>
                {FULFILMENT_STATUS_LABELS[order.fulfilmentStatus] ?? order.fulfilmentStatus}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">
              Placed {formatDateTime(order.createdAt)} · updated {formatDateTime(order.updatedAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Link
              href={`/admin/orders/${order.id}/invoice`}
              target="_blank"
              className="btn btn-outline text-xs"
              title="Open the VAT invoice"
            >
              <ReceiptIcon className="h-4 w-4" />
              Invoice
            </Link>
            <a
              href={receiptPath(order.reference)}
              target="_blank"
              rel="noopener"
              className="btn btn-outline text-xs"
              title="The customer's own order page: receipt and live status. Share this link with the customer."
            >
              <ReceiptIcon className="h-4 w-4" />
              Customer view
            </a>
            <Link
              href={`/admin/orders/${order.id}/packing-slip`}
              target="_blank"
              className="btn btn-outline text-xs"
              title="Open the packing slip"
            >
              <ClipboardSlip />
              Packing slip
            </Link>
            <PrintButton className="text-xs" />
            {isOwner && (
              <form action={deleteOrder}>
                <input type="hidden" name="id" value={order.id} />
                <input type="hidden" name="redirectTo" value="/admin/orders" />
                <ConfirmButton
                  message={`Delete order ${order.reference}? Held stock will be returned to the catalogue.`}
                  className="btn btn-outline text-xs text-red-600 hover:border-red-200 hover:bg-red-50"
                  title="Delete order"
                >
                  <TrashIcon className="h-4 w-4" />
                  Delete
                </ConfirmButton>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:px-8">
        <div className="space-y-5">
          <OrderProgress
            status={order.status}
            paymentStatus={order.paymentStatus}
            fulfilmentStatus={order.fulfilmentStatus}
            fulfillment={order.fulfillment}
          />

          <OrderItemsCard
            orderId={order.id}
            deliveryFee={order.deliveryFee}
            editable={order.status !== "cancelled"}
            items={order.items.map((item) => ({
              key: item.id,
              orderItemId: item.id,
              productId: item.productId ?? undefined,
              name: item.name,
              price: item.price,
              qty: item.qty,
              serials: item.units.map((unit) => unit.serial),
              tracked: item.product?.trackUnits ?? false,
              missingSerial:
                (item.product?.trackUnits ?? false) &&
                item.units.length === 0 &&
                order.status !== "cancelled",
            }))}
          />

          {/* Returns -------------------------------------------------- */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <RotateCcwIcon className="h-4 w-4 text-muted" />
                Returns & refunds
              </h2>
              {openReturns > 0 && (
                <span className="badge bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                  {openReturns} open
                </span>
              )}
            </div>

            {order.returns.length === 0 && (
              <p className="px-5 py-4 text-sm text-muted">
                No returns recorded for this order.
              </p>
            )}

            <ul className="divide-y divide-line">
              {order.returns.map((entry) => {
                const amount = entry.items.reduce((sum, item) => sum + item.price * item.qty, 0);
                return (
                  <li key={entry.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`badge ${RETURN_STATUS_STYLES[entry.status] ?? ""}`}>
                          {returnStatusLabel(entry.status)}
                        </span>
                        {entry.source === "customer" && (
                          <span className="badge bg-violet-50 text-violet-700 ring-1 ring-violet-200">Asked online</span>
                        )}
                        <span className="text-xs text-faint">{formatDateTime(entry.createdAt)}</span>
                      </div>
                      <span className="text-sm font-semibold text-ink">{formatAED(entry.refundAmount || amount)}</span>
                    </div>

                    <p className="mt-2 text-xs text-muted">Reason: {entry.reason}</p>
                    <ul className="mt-1.5 space-y-1 text-sm text-ink-soft">
                      {entry.items.map((item) => (
                        <li key={item.id}>
                          {item.name} ×{item.qty} — {formatAED(item.price * item.qty)}
                          {item.restocked && <span className="ml-2 text-[11px] text-emerald-600">restocked</span>}
                        </li>
                      ))}
                    </ul>
                    {entry.notes && (
                      <p className="mt-1.5 whitespace-pre-line text-xs text-muted">
                        {entry.source === "customer" && <span className="font-semibold text-ink-soft">Customer&apos;s note: </span>}
                        {entry.notes}
                      </p>
                    )}

                    {entry.status !== "refunded" && entry.status !== "rejected" && (
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        {entry.status === "requested" && (
                          <form action={updateReturnStatus}>
                            <input type="hidden" name="returnId" value={entry.id} />
                            <input type="hidden" name="status" value="received" />
                            <button type="submit" className="btn btn-outline text-xs">
                              Mark received back
                            </button>
                          </form>
                        )}
                        <form action={updateReturnStatus} className="flex items-end gap-2">
                          <input type="hidden" name="returnId" value={entry.id} />
                          <input type="hidden" name="status" value="refunded" />
                          <label className="text-[11px] font-medium text-faint">
                            Refund AED
                            <input
                              name="refundAmount"
                              defaultValue={entry.refundAmount || amount}
                              inputMode="numeric"
                              className="field mt-1 w-24 py-1.5 text-sm"
                            />
                          </label>
                          <button type="submit" className="btn btn-primary text-xs">
                            Issue refund
                          </button>
                        </form>
                        {entry.status === "requested" && (
                          <form action={updateReturnStatus}>
                            <input type="hidden" name="returnId" value={entry.id} />
                            <input type="hidden" name="status" value="rejected" />
                            <ConfirmButton message="Reject this return?" className="btn btn-outline text-xs">
                              Reject
                            </ConfirmButton>
                          </form>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {order.items.some((item) => returnableQty(item) > 0) && (
              <details className="border-t border-line px-5 py-3">
                <summary className="cursor-pointer text-xs font-semibold text-brand marker:content-['']">
                  + Record a return
                </summary>
                <form action={createReturn} className="mt-3 space-y-3">
                  <input type="hidden" name="orderId" value={order.id} />

                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate text-sm text-ink">
                          {item.name}
                          <span className="ml-2 text-xs text-faint">
                            ordered ×{item.qty}
                            {returnableQty(item) < item.qty && ` · ${returnableQty(item)} returnable`}
                          </span>
                        </span>
                        <label className="flex items-center gap-2 text-xs text-faint">
                          Return
                          <input
                            type="number"
                            name={`qty-${item.id}`}
                            min={0}
                            max={returnableQty(item)}
                            defaultValue={0}
                            className="field w-20 py-1.5 text-sm"
                          />
                        </label>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="label">
                      Reason
                      <select name="reason" className="field mt-1 font-normal">
                        {RETURN_REASONS.map((reason) => (
                          <option key={reason} value={reason}>
                            {reason}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="label">
                      Refund amount (optional)
                      <input name="refundAmount" inputMode="numeric" placeholder="Auto from items" className="field mt-1 font-normal" />
                    </label>
                  </div>

                  <label className="label">
                    Notes
                    <textarea name="notes" rows={2} className="field mt-1 font-normal" placeholder="Condition, packaging, courier…" />
                  </label>

                  <button type="submit" className="btn btn-primary text-sm">
                    Create return
                  </button>
                </form>
              </details>
            )}
          </section>

          {order.notes && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Customer note</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-muted">{order.notes}</p>
            </section>
          )}

          {/* Activity timeline --------------------------------------- */}
          <section className="card overflow-hidden">
            <div className="border-b border-line px-5 py-3.5">
              <h2 className="text-sm font-semibold text-ink">Activity</h2>
            </div>

            <form action={addOrderNote} className="flex items-start gap-2 border-b border-line px-5 py-3">
              <input type="hidden" name="id" value={order.id} />
              <input
                name="note"
                placeholder="Add an internal note — calls made, promises, delivery details…"
                className="field"
                autoComplete="off"
              />
              <button type="submit" className="btn btn-outline text-sm">
                Add
              </button>
            </form>

            <ol className="px-5 py-4">
              {order.activity.length === 0 && (
                <li className="text-sm text-muted">No activity yet — actions you take will show up here.</li>
              )}
              {order.activity.map((event, index) => (
                <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {index !== order.activity.length - 1 && (
                    <span className="absolute left-[7px] top-5 h-full w-px bg-line" aria-hidden="true" />
                  )}
                  <span
                    className={`relative mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white ${
                      event.action === "order.note" ? "bg-amber-400" : event.action.startsWith("return") ? "bg-violet-500" : "bg-brand"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-ink">
                      <span className="font-semibold">{ACTION_LABELS[event.action] ?? "Update"}</span>
                      <span className="text-muted"> · {event.summary}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-faint">
                      {event.actorName} · {formatDateTime(event.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Customer</h2>
            <p className="mt-2 text-sm font-semibold text-ink">{order.customer}</p>
            <div className="mt-2 space-y-2 text-sm">
              {order.email && (
                <a href={`mailto:${order.email}`} className="flex items-center gap-2 text-muted hover:text-brand">
                  <MailIcon className="h-4 w-4" />
                  {order.email}
                </a>
              )}
              <a href={`tel:${order.phone}`} className="flex items-center gap-2 text-muted hover:text-brand">
                <PhoneIcon className="h-4 w-4" />
                {order.phone}
              </a>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 print:hidden">
              <a href={customerWhatsApp} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp text-xs">
                <WhatsAppIcon className="h-4 w-4" />
                WhatsApp
              </a>
              <a href={`tel:${order.phone}`} className="btn btn-outline text-xs">
                <PhoneIcon className="h-4 w-4" />
                Call
              </a>
            </div>
          </section>

          <OrderMessageCard
            order={{
              reference: order.reference,
              customer: order.customer,
              phone: order.phone,
              email: order.email,
              items: order.items.map((item) => ({
                name: item.name,
                qty: item.qty,
                price: item.price,
              })),
              total: order.total,
              fulfillment: order.fulfillment,
              address: order.address,
              emirate: order.emirate,
              status: order.status,
              paymentStatus: order.paymentStatus,
              receiptUrls: {
                en: absoluteUrl(receiptPath(order.reference, "en")),
                ar: absoluteUrl(receiptPath(order.reference, "ar")),
              },
            }}
          />

          {/* Payment -------------------------------------------------- */}
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CreditCardIcon className="h-4 w-4 text-muted" />
                Payment
              </h2>
              <span className={`badge ${PAYMENT_STATUS_STYLES[order.paymentStatus] ?? ""}`}>
                {paymentStatusLabel(order.paymentStatus)}
              </span>
            </div>

            <p className="mt-2 text-sm text-ink-soft">{paymentLabel(order.paymentMethod)}</p>
            {order.paidAt && <p className="mt-1 text-xs text-faint">Paid {formatDateTime(order.paidAt)}</p>}
            {order.refundedAmount > 0 && (
              <p className="mt-1 text-xs text-violet-600">Refunded {formatAED(order.refundedAmount)}</p>
            )}

            <AutoSubmitForm action={updatePaymentStatus} className="mt-3">
              <input type="hidden" name="id" value={order.id} />
              <select name="paymentStatus" defaultValue={order.paymentStatus} className="field">
                {PAYMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {paymentStatusLabel(status)}
                  </option>
                ))}
              </select>
            </AutoSubmitForm>

            <form action={updatePaymentStatus} className="mt-2 flex items-end gap-2">
              <input type="hidden" name="id" value={order.id} />
              <input type="hidden" name="paymentStatus" value={order.paymentStatus} />
              <label className="label flex-1">
                Reference
                <input
                  name="paymentReference"
                  defaultValue={order.paymentReference ?? ""}
                  placeholder="Transfer ref, receipt no…"
                  className="field mt-1 font-normal"
                />
              </label>
              <button type="submit" className="btn btn-outline text-xs">
                Save
              </button>
            </form>
          </section>

          {/* Fulfilment ---------------------------------------------- */}
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <TruckIcon className="h-4 w-4 text-muted" />
                Fulfilment
              </h2>
              <span className={`badge ${FULFILMENT_STATUS_STYLES[order.fulfilmentStatus] ?? ""}`}>
                {FULFILMENT_STATUS_LABELS[order.fulfilmentStatus] ?? order.fulfilmentStatus}
              </span>
            </div>

            <form action={updateFulfilment} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={order.id} />
              <select name="fulfilmentStatus" defaultValue={order.fulfilmentStatus} className="field">
                {FULFILMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {FULFILMENT_STATUS_LABELS[status] ?? status}
                  </option>
                ))}
              </select>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="label">
                  Carrier
                  <select name="carrier" defaultValue={order.carrier ?? CARRIERS[0]} className="field mt-1 font-normal">
                    {CARRIERS.map((carrier) => (
                      <option key={carrier} value={carrier}>
                        {carrier}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="label">
                  Tracking number
                  <input
                    name="trackingNumber"
                    defaultValue={order.trackingNumber ?? ""}
                    placeholder="AWB / waybill"
                    className="field mt-1 font-normal"
                  />
                </label>
              </div>

              <button type="submit" className="btn btn-primary w-full text-sm">
                Save fulfilment
              </button>
            </form>

            {order.deliveredAt && (
              <p className="mt-2 text-xs text-emerald-600">
                {order.fulfilmentStatus === "collected" ? "Collected" : "Delivered"} {formatDateTime(order.deliveredAt)}
              </p>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">
              {order.fulfillment === "pickup" ? "Pickup" : "Delivery address"}
            </h2>
            <div className="mt-3 flex items-start gap-3 text-sm">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand/8 text-brand">
                {order.fulfillment === "pickup" ? (
                  <StoreIcon className="h-4 w-4" />
                ) : (
                  <TruckIcon className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0">
                <p className="font-medium text-ink">{fulfillmentLabel(order.fulfillment)}</p>
                {order.fulfillment === "pickup" ? (
                  <p className="mt-0.5 text-muted">
                    {settings.street}, {settings.city}
                  </p>
                ) : (
                  <p className="mt-0.5 text-muted">
                    {order.address}
                    {order.emirate ? `, ${order.emirate}` : ""}
                  </p>
                )}
                {order.fulfillment === "delivery" && order.address && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline print:hidden"
                  >
                    <MapPinIcon className="h-3.5 w-3.5" />
                    Open in Maps
                  </a>
                )}
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Order total</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium text-ink">{formatAED(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd className="font-medium text-ink">
                  {order.deliveryFee === 0 ? "Free" : formatAED(order.deliveryFee)}
                </dd>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount{order.discountCode ? ` (${order.discountCode})` : ""}</dt>
                  <dd className="font-medium">−{formatAED(order.discountAmount)}</dd>
                </div>
              )}
              {order.refundedAmount > 0 && (
                <div className="flex justify-between text-violet-600">
                  <dt>Refunded</dt>
                  <dd className="font-medium">−{formatAED(order.refundedAmount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 text-base">
                <dt className="font-semibold text-ink">
                  {order.refundedAmount > 0 ? "Net total" : "Total"}
                </dt>
                <dd className="font-bold text-ink">
                  {formatAED(order.refundedAmount > 0 ? order.total - order.refundedAmount : order.total)}
                </dd>
              </div>
              <div className="flex justify-between text-xs text-faint">
                <dt>Includes VAT ({vatLabel}%)</dt>
                <dd>{formatAED(vat.vat)}</dd>
              </div>
              {hasCost && (
                <>
                  <div className="flex justify-between border-t border-line pt-2 text-xs">
                    <dt className="text-faint">Cost of goods</dt>
                    <dd className="text-muted">{formatAED(cogs)}</dd>
                  </div>
                  <div className="flex justify-between text-xs">
                    <dt className="text-faint">Gross profit</dt>
                    <dd className={`font-semibold ${grossProfit > 0 ? "text-emerald-600" : "text-red-600"}`}>
                      {formatAED(grossProfit)} · {grossPct}%
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </section>

          <section className="card p-5 print:hidden">
            <h2 className="text-sm font-semibold text-ink">Order status</h2>
            <OrderStatusForm
              action={updateOrderStatus}
              orderId={order.id}
              status={order.status}
              statuses={ORDER_STATUSES}
              className="mt-2"
            />
            <p className="mt-2 text-[11px] text-faint">
              {order.status === "cancelled"
                ? "Cancelled orders can't be re-opened — place a new order to sell these items again."
                : order.holdsStock
                  ? "This order is holding stock. Cancelling returns the units to the catalogue."
                  : "No stock is held for this order."}
            </p>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Next steps</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {steps.map((step) => (
                <li key={step.label} className="flex items-start gap-2">
                  {step.done ? (
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
                  )}
                  <span className={step.done ? "text-faint line-through" : "text-muted"}>{step.label}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/admin/orders"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline print:hidden"
            >
              Back to all orders <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </section>

          <section className="card p-5 print:hidden">
            <h2 className="text-sm font-semibold text-ink">Documents</h2>
            <div className="mt-3 space-y-2">
              <Link
                href={`/admin/orders/${order.id}/invoice`}
                target="_blank"
                className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-ink-soft transition hover:border-brand/40 hover:text-brand"
              >
                VAT invoice
                <ExternalLinkIcon className="h-4 w-4" />
              </Link>
              <Link
                href={`/admin/orders/${order.id}/packing-slip`}
                target="_blank"
                className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm text-ink-soft transition hover:border-brand/40 hover:text-brand"
              >
                Packing slip
                <ExternalLinkIcon className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function ClipboardSlip() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 4h6v3H9z" />
      <path d="M15 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  );
}
