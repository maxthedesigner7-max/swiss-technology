import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardIcon } from "@/components/icons";
import { containsText, prisma } from "@/lib/db";
import { daysOnHand } from "@/lib/ageing";
import { formatAED, formatDate } from "@/lib/format";
import {
  isPlaceholderSerial,
  PENDING_SERIAL_LABEL,
  UNIT_STATUS_LABELS,
  UNIT_STATUS_STYLES,
} from "@/lib/unit-meta";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Serial lookup — Admin" };

export default async function AdminSerialsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requireAdmin();

  const { q, status } = await searchParams;
  const query = (q ?? "").trim();

  const where: Record<string, unknown> = {};
  if (query) {
    where.OR = [
      { serial: containsText(query) },
      { product: { name: containsText(query) } },
      { product: { brand: containsText(query) } },
    ];
  }
  if (status && ["in_stock", "sold", "faulty", "returned"].includes(status)) {
    where.status = status;
  }

  const units = await prisma.productUnit.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: {
      product: { select: { id: true, name: true, slug: true, brand: true, category: true } },
      orderItem: {
        select: {
          id: true,
          order: { select: { id: true, reference: true, customer: true, createdAt: true, status: true } },
        },
      },
    },
  });

  const counts = await prisma.productUnit.groupBy({ by: ["status"], _count: { _all: true } });
  const byStatus = Object.fromEntries(counts.map((row) => [row.status, row._count._all]));
  const trackedProducts = await prisma.product.count({ where: { trackUnits: true } });

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-ink">
            <ClipboardIcon className="h-6 w-6 text-brand" />
            Serial lookup
          </h1>
          <p className="mt-1 text-sm text-muted">
            Every tracked device with its serial, condition and the order it was sold on — for warranty
            claims, trade-in checks and provenance.
          </p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { label: "Devices tracked", value: Object.values(byStatus).reduce((sum, n) => sum + n, 0) },
            { label: "In stock", value: byStatus.in_stock ?? 0 },
            { label: "Sold", value: byStatus.sold ?? 0 },
            { label: "Tracked products", value: trackedProducts },
          ].map((tile) => (
            <div key={tile.label} className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">{tile.label}</p>
              <p className="mt-1.5 text-xl font-bold text-ink">{tile.value}</p>
            </div>
          ))}
        </div>

        <form className="card mt-5 flex flex-wrap items-end gap-3 p-4" method="get">
          <div className="min-w-[220px] flex-1">
            <label className="label" htmlFor="serial-q">
              Search
            </label>
            <input
              id="serial-q"
              name="q"
              type="search"
              defaultValue={query}
              className="field"
              placeholder="Serial, IMEI, product or brand…"
            />
          </div>
          <div className="w-48">
            <label className="label" htmlFor="serial-status">
              Status
            </label>
            <select id="serial-status" name="status" className="field" defaultValue={status ?? ""}>
              <option value="">All</option>
              {Object.entries(UNIT_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            Search
          </button>
          {query || status ? (
            <Link href="/admin/serials" className="btn btn-outline">
              Reset
            </Link>
          ) : null}
        </form>

        {units.length === 0 ? (
          <div className="card mt-5 px-5 py-10 text-center">
            <p className="text-sm font-semibold text-ink">No devices found</p>
            <p className="mt-1 text-sm text-muted">
              {trackedProducts === 0
                ? "No product tracks its devices yet. Turn on “Track each device individually” in a product to start."
                : "Try a different serial, product or status."}
            </p>
          </div>
        ) : (
          <div className="card mt-5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-5 py-2.5 font-semibold">Serial / IMEI</th>
                    <th className="px-4 py-2.5 font-semibold">Device</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Condition</th>
                    <th className="px-4 py-2.5 font-semibold">Cost</th>
                    <th className="px-4 py-2.5 font-semibold">In stock</th>
                    <th className="px-4 py-2.5 font-semibold">Sold on</th>
                    <th className="px-4 py-2.5 font-semibold">Customer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {units.map((unit) => (
                    <tr key={unit.id} className="transition hover:bg-surface/50">
                      <td className="px-5 py-2.5">
                        <p className="font-mono text-xs text-ink">
                          {isPlaceholderSerial(unit.serial) ? (
                            <span className="text-amber-600">{PENDING_SERIAL_LABEL}</span>
                          ) : (
                            unit.serial
                          )}
                        </p>
                        {isPlaceholderSerial(unit.serial) && (
                          <p className="mt-0.5 text-[11px] text-faint">
                            {unit.serial} · add the IMEI in the product editor
                          </p>
                        )}
                        {unit.note && !isPlaceholderSerial(unit.serial) && (
                          <p className="mt-0.5 text-[11px] text-faint">{unit.note}</p>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/admin/products/${unit.product.id}`}
                          className="text-xs font-medium text-ink hover:text-brand"
                        >
                          {unit.product.name}
                        </Link>
                        <p className="text-[11px] text-faint">{unit.product.brand}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`badge ${UNIT_STATUS_STYLES[unit.status] ?? "bg-zinc-100 text-zinc-600"}`}>
                          {UNIT_STATUS_LABELS[unit.status] ?? unit.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted">{unit.condition ?? "—"}</td>
                      <td className="px-4 py-2.5 text-xs text-muted">
                        {unit.costPrice ? formatAED(unit.costPrice) : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted">
                        {daysOnHand(unit.stockedAt)} days
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {unit.orderItem?.order ? (
                          <Link
                            href={`/admin/orders/${unit.orderItem.order.id}`}
                            className="font-medium text-brand hover:underline"
                          >
                            {unit.orderItem.order.reference}
                          </Link>
                        ) : (
                          <span className="text-faint">—</span>
                        )}
                        {unit.orderItem?.order && (
                          <p className="text-[11px] text-faint">{formatDate(unit.orderItem.order.createdAt)}</p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted">
                        {unit.orderItem?.order?.customer ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
