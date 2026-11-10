import type { Metadata } from "next";
import Image from "@/components/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatAED, formatDate } from "@/lib/format";
import { getStoreSettings } from "@/lib/settings";
import { vatBreakdownAtRate, vatRatePercent } from "@/lib/store-config";
import { fulfillmentLabel, paymentLabel, paymentStatusLabel } from "@/lib/site";
import { displaySerial } from "@/lib/unit-meta";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Tax invoice — Admin" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("orders");
  const { id } = await params;

  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: { items: { include: { units: { select: { id: true, serial: true } } } } },
    }),
    getStoreSettings(),
  ]);

  if (!order) notFound();

  const vat = vatBreakdownAtRate(order.total, settings.vatRate);
  const goodsDiscount = order.discountType === "free-delivery" ? 0 : order.discountAmount;
  const netProduct = vatBreakdownAtRate(Math.max(0, order.subtotal - goodsDiscount), settings.vatRate);
  const unitCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const vatLabel = vatRatePercent(settings.vatRate);

  return (
    <article className="mx-auto max-w-[210mm] bg-white px-8 py-8 shadow-sm print:max-w-none print:px-0 print:py-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-ink pb-5">
        <div>
          <Image src="/logo-wordmark.png" alt={settings.storeName} width={180} height={48} className="h-11 w-auto" />
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {settings.street}
            <br />
            {settings.city}, {settings.country}
            <br />
            {settings.phone} · {settings.email}
          </p>
        </div>
        <div className="text-right">
          <h1 className="text-2xl font-bold uppercase tracking-tight text-ink">Tax invoice</h1>
          <p className="mt-1 font-mono text-sm text-ink-soft">INV-{order.reference}</p>
          <p className="mt-1 text-xs text-muted">Date: {formatDate(order.createdAt)}</p>
          <p className="text-xs text-muted">Order: {order.reference}</p>
          <p className="mt-2 text-[11px] text-faint">
            Seller TRN: {settings.trn ? settings.trn : "__________________________"}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-6 py-5">
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint">Billed to</h2>
          <p className="mt-2 text-sm font-semibold text-ink">{order.customer}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {order.phone}
            {order.email && (
              <>
                <br />
                {order.email}
              </>
            )}
            {order.address && (
              <>
                <br />
                {order.address}
                {order.emirate ? `, ${order.emirate}` : ""}
              </>
            )}
          </p>
        </div>
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint">
            {order.fulfillment === "pickup" ? "Collection" : "Delivery"}
          </h2>
          <p className="mt-2 text-sm text-ink">
            {order.fulfillment === "pickup"
              ? `${settings.storeName}, ${settings.street}, ${settings.city}`
              : order.address
                ? `${order.address}${order.emirate ? `, ${order.emirate}` : ""}`
                : "—"}
          </p>
          <p className="mt-1 text-xs text-muted">Method: {fulfillmentLabel(order.fulfillment)}</p>
          <p className="text-xs text-muted">
            Payment: {paymentLabel(order.paymentMethod)} · {paymentStatusLabel(order.paymentStatus)}
          </p>
          {order.paymentReference && <p className="text-xs text-muted">Reference: {order.paymentReference}</p>}
        </div>
      </section>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-y border-line bg-surface text-left text-[11px] uppercase tracking-wider text-faint">
            <th className="px-3 py-2.5 font-semibold">#</th>
            <th className="px-3 py-2.5 font-semibold">Description</th>
            <th className="px-3 py-2.5 text-center font-semibold">Qty</th>
            <th className="px-3 py-2.5 text-right font-semibold">Unit price</th>
            <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {order.items.map((item, index) => (
            <tr key={item.id}>
              <td className="px-3 py-2.5 text-muted">{index + 1}</td>
              <td className="px-3 py-2.5 font-medium text-ink">
                {item.name}
                <span className="ml-2 text-[11px] font-normal text-faint">certified pre-owned</span>
                {item.units.length > 0 && (
                  <span className="mt-0.5 block font-mono text-[11px] font-normal text-muted">
                    Serial{item.units.length > 1 ? "s" : ""}:{" "}
                    {item.units.map((unit) => displaySerial(unit.serial)).join(", ")}
                  </span>
                )}
              </td>
              <td className="px-3 py-2.5 text-center text-ink">{item.qty}</td>
              <td className="px-3 py-2.5 text-right text-muted">{formatAED(item.price)}</td>
              <td className="px-3 py-2.5 text-right font-semibold text-ink">{formatAED(item.price * item.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-5 flex justify-end">
        <dl className="w-full max-w-xs space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal ({unitCount} unit{unitCount === 1 ? "" : "s"})</dt>
            <dd className="font-medium text-ink">{formatAED(order.subtotal)}</dd>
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
            <div className="flex justify-between text-violet-700">
              <dt>Refunded</dt>
              <dd className="font-medium">−{formatAED(order.refundedAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-2">
            <dt className="font-semibold text-ink">Total (incl. VAT)</dt>
            <dd className="font-bold text-ink">
              {formatAED(order.refundedAmount > 0 ? order.total - order.refundedAmount : order.total)}
            </dd>
          </div>
          <div className="space-y-1 border-t border-line pt-2 text-xs text-muted">
            <div className="flex justify-between">
              <dt>Net of VAT (goods)</dt>
              <dd>{formatAED(netProduct.net)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>VAT {vatLabel}%</dt>
              <dd>{formatAED(vat.vat)}</dd>
            </div>
          </div>
        </dl>
      </section>

      <footer className="mt-8 border-t border-line pt-4 text-[11px] leading-relaxed text-faint">
        <p>
          Prices are in AED and include {vatLabel}% UAE VAT. Goods sold are certified pre-owned devices covered by the
          store warranty stated at the point of sale.
        </p>
        <p className="mt-1">
          Thank you for shopping with {settings.storeName} — {settings.phone} · {settings.email}
        </p>
      </footer>
    </article>
  );
}
