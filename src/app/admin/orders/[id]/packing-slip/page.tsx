import type { Metadata } from "next";
import Image from "@/components/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { FULFILMENT_STATUS_LABELS, fulfillmentLabel, SITE } from "@/lib/site";
import { displaySerial } from "@/lib/unit-meta";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Packing slip — Admin" };

export default async function PackingSlipPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("orders");
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { units: { select: { id: true, serial: true } } } } },
  });

  if (!order) notFound();

  const unitCount = order.items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <article className="mx-auto max-w-[210mm] bg-white px-8 py-8 shadow-sm print:max-w-none print:px-0 print:py-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b-2 border-ink pb-5">
        <div>
          <Image src="/logo-wordmark.png" alt={SITE.name} width={180} height={48} className="h-11 w-auto" />
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {SITE.street}
            <br />
            {SITE.city}, {SITE.country}
            <br />
            {SITE.phone}
          </p>
        </div>
        <div className="text-right">
          <h1 className="text-2xl font-bold uppercase tracking-tight text-ink">Packing slip</h1>
          <p className="mt-1 font-mono text-sm text-ink-soft">{order.reference}</p>
          <p className="mt-1 text-xs text-muted">Date: {formatDate(order.createdAt)}</p>
          <p className="text-xs text-muted">
            {fulfillmentLabel(order.fulfillment)} · {FULFILMENT_STATUS_LABELS[order.fulfilmentStatus] ?? order.fulfilmentStatus}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-6 py-5">
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint">Ship to</h2>
          <p className="mt-2 text-sm font-semibold text-ink">{order.customer}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {order.phone}
            {order.fulfillment === "delivery" && order.address && (
              <>
                <br />
                {order.address}
                {order.emirate ? `, ${order.emirate}` : ""}
              </>
            )}
            {order.fulfillment === "pickup" && (
              <>
                <br />
                Collected from {SITE.street}, {SITE.city}
              </>
            )}
          </p>
        </div>
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-faint">Courier</h2>
          <p className="mt-2 text-sm text-ink">{order.carrier ?? "—"}</p>
          <p className="text-xs text-muted">Tracking: {order.trackingNumber ?? "—"}</p>
          {order.notes && <p className="mt-2 text-xs text-muted">Customer note: {order.notes}</p>}
        </div>
      </section>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-y border-line bg-surface text-left text-[11px] uppercase tracking-wider text-faint">
            <th className="w-10 px-3 py-2.5 font-semibold">✓</th>
            <th className="px-3 py-2.5 font-semibold">Device</th>
            <th className="w-20 px-3 py-2.5 text-center font-semibold">Qty</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {order.items.map((item) => (
            <tr key={item.id}>
              <td className="px-3 py-3">
                <span className="inline-block h-4 w-4 rounded border border-line" aria-hidden="true" />
              </td>
              <td className="px-3 py-3 font-medium text-ink">
                {item.name}
                {item.units.length > 0 && (
                  <span className="mt-0.5 block font-mono text-[11px] font-normal text-muted">
                    Serial{item.units.length > 1 ? "s" : ""}:{" "}
                    {item.units.map((unit) => displaySerial(unit.serial)).join(", ")}
                  </span>
                )}
              </td>
              <td className="px-3 py-3 text-center text-ink">{item.qty}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-line">
            <td className="px-3 py-2.5" />
            <td className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-faint">
              Total units
            </td>
            <td className="px-3 py-2.5 text-center font-bold text-ink">{unitCount}</td>
          </tr>
        </tfoot>
      </table>

      <section className="mt-10 grid grid-cols-2 gap-10 text-xs text-muted">
        <div>
          <p className="border-t border-line pt-2">Packed by</p>
        </div>
        <div>
          <p className="border-t border-line pt-2">Received by (name & signature)</p>
        </div>
      </section>

      <footer className="mt-8 border-t border-line pt-4 text-[11px] text-faint">
        <p>
          Please check the device and accessories on receipt. Warranty terms are printed on your invoice. Questions?{" "}
          {SITE.phone} · {SITE.email}
        </p>
      </footer>
    </article>
  );
}
