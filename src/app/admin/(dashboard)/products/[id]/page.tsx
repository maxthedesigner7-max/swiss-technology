import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { ProductUnitsPanel } from "@/components/admin/product-units-panel";
import { prisma } from "@/lib/db";
import { formatAED, formatDate, formatDateTime, parseJsonArray } from "@/lib/format";
import { ageBucketFor, daysOnHand } from "@/lib/ageing";
import { STOCK_MOVEMENT_LABELS, STOCK_MOVEMENT_STYLES } from "@/lib/inventory";
import { displaySerial } from "@/lib/unit-meta";
import { requirePermission } from "@/lib/auth";
import { getCategories } from "@/lib/categories";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit product — Admin" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("products");
  const { id } = await params;
  const [product, movements, units, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.stockMovement.findMany({ where: { productId: id }, orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.productUnit.findMany({
      where: { productId: id },
      orderBy: { createdAt: "asc" },
      include: { orderItem: { select: { order: { select: { id: true, reference: true } } } } },
    }),
    getCategories(),
  ]);
  if (!product) notFound();

  const days = daysOnHand(product.stockedAt);
  const ageBucket = ageBucketFor(days);

  const unitRows = units.map((unit) => ({
    id: unit.id,
    serial: unit.serial,
    status: unit.status,
    condition: unit.condition,
    costPrice: unit.costPrice,
    note: unit.note,
    stockedAt: unit.stockedAt.toISOString(),
    soldOn: unit.orderItem?.order
      ? { reference: unit.orderItem.order.reference, orderId: unit.orderItem.order.id }
      : null,
  }));

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/admin/products" className="text-xs font-medium text-muted transition hover:text-brand">
            ← Products
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Edit product</h1>
          <p className="mt-1 text-sm text-muted">
            {product.name} · <span className="font-mono text-xs">/{product.slug.split("/").join("")}</span>
          </p>
        </div>
      </div>
      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <ProductForm
          categories={categories}
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            brand: product.brand,
            category: product.category,
            condition: product.condition,
            price: product.price,
            costPrice: product.costPrice,
            oldPrice: product.oldPrice,
            storage: product.storage,
            color: product.color,
            battery: product.battery,
            processor: product.processor,
            ram: product.ram,
            graphics: product.graphics,
            screen: product.screen,
            description: product.description,
            features: parseJsonArray(product.features),
            featuresAr: parseJsonArray(product.featuresAr),
            images: parseJsonArray(product.images),
            descriptionAr: product.descriptionAr,
            colorAr: product.colorAr,
            batteryAr: product.batteryAr,
            stock: product.stock,
            trackUnits: product.trackUnits,
            status: product.status,
            featured: product.featured,
          }}
        />

        {product.trackUnits ? (
          <ProductUnitsPanel productId={product.id} units={unitRows} stock={product.stock} />
        ) : (
          <section className="card mt-6 px-5 py-5">
            <h2 className="text-sm font-semibold text-ink">Devices</h2>
            <p className="mt-1 text-xs text-muted">
              This listing is not tracked per device. Turn on{" "}
              <span className="font-semibold text-ink">Track each device individually</span> in the
              pricing &amp; stock section above and save, then add the serial / IMEI of every device in
              stock.
            </p>
          </section>
        )}

        <section className="card mt-6 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Stock history</h2>
              <p className="mt-0.5 text-xs text-faint">
                {product.stock} unit{product.stock === 1 ? "" : "s"} on hand ·{" "}
                {product.costPrice > 0 ? `${formatAED(product.costPrice)} cost` : "no cost set"} ·{" "}
                {product.stock > 0 ? (
                  <span className={`font-medium ${ageBucket.text}`}>
                    {days === 0 ? "received today" : `${days} days on hand`}
                  </span>
                ) : (
                  "out of stock"
                )}{" "}
                · since {formatDate(product.stockedAt)}
              </p>
            </div>
            <Link
              href="/admin/inventory"
              className="text-xs font-semibold text-ink-soft transition hover:text-brand"
            >
              Open inventory →
            </Link>
          </div>

          {movements.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              No movements recorded yet. Receive stock or edit the stock count to start the ledger.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface/70 text-left text-[11px] uppercase tracking-wider text-faint">
                    <th className="px-5 py-2.5 font-semibold">When</th>
                    <th className="px-4 py-2.5 font-semibold">Type</th>
                    <th className="px-4 py-2.5 font-semibold">Change</th>
                    <th className="px-4 py-2.5 font-semibold">Serial</th>
                    <th className="px-4 py-2.5 font-semibold">Unit cost</th>
                    <th className="px-4 py-2.5 font-semibold">Reference / note</th>
                    <th className="px-4 py-2.5 font-semibold">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {movements.map((entry) => (
                    <tr key={entry.id} className="transition hover:bg-surface/50">
                      <td className="whitespace-nowrap px-5 py-2.5 text-xs text-muted">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`badge ${
                            STOCK_MOVEMENT_STYLES[entry.type] ?? "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200"
                          }`}
                        >
                          {STOCK_MOVEMENT_LABELS[entry.type as keyof typeof STOCK_MOVEMENT_LABELS] ?? entry.type}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-2.5 font-semibold ${
                          entry.qty >= 0 ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {entry.qty > 0 ? "+" : ""}
                        {entry.qty}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-muted">
                        {entry.unitSerial ? displaySerial(entry.unitSerial) : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-muted">
                        {entry.unitCost > 0 ? formatAED(entry.unitCost) : "—"}
                      </td>
                      <td className="max-w-[300px] px-4 py-2.5">
                        <p className="truncate text-xs text-ink-soft">{entry.reference ?? "—"}</p>
                        {entry.note && <p className="truncate text-[11px] text-faint">{entry.note}</p>}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted">{entry.actorName ?? "System"}</td>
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
