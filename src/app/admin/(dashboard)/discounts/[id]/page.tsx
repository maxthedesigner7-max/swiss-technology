import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { DiscountForm } from "@/components/admin/discount-form";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatAED, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit discount — Admin" };

export default async function AdminEditDiscountPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("discounts");
  const { id } = await params;

  const discount = await prisma.discount.findUnique({
    where: { id },
    include: {
      orders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, reference: true, customer: true, discountAmount: true, total: true, createdAt: true },
      },
    },
  });

  if (!discount) notFound();

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link
            href="/admin/discounts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-brand"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            All discounts
          </Link>
          <h1 className="mt-2 font-mono text-2xl font-bold tracking-tight text-ink">{discount.code}</h1>
          <p className="mt-1 text-sm text-muted">{discount.description || "Checkout discount"}</p>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <DiscountForm
          discount={{
            id: discount.id,
            code: discount.code,
            description: discount.description,
            type: discount.type,
            value: discount.value,
            minSubtotal: discount.minSubtotal,
            maxUses: discount.maxUses,
            startsAt: discount.startsAt,
            endsAt: discount.endsAt,
            active: discount.active,
            usedCount: discount.usedCount,
          }}
        />

        <section className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Recent redemptions</h2>
            <p className="mt-0.5 text-xs text-faint">The last 10 orders placed with this code.</p>
          </div>
          {discount.orders.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No orders have used this code yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-surface/70 text-[11px] uppercase tracking-wider text-faint">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Order</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 text-right font-semibold">Discount</th>
                    <th className="px-5 py-3 text-right font-semibold">Order total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {discount.orders.map((order) => (
                    <tr key={order.id} className="transition hover:bg-surface/50">
                      <td className="px-5 py-3">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="font-mono text-xs font-semibold text-ink transition hover:text-brand"
                        >
                          {order.reference}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">{order.customer}</td>
                      <td className="px-4 py-3 text-xs text-muted">{formatDateTime(order.createdAt)}</td>
                      <td className="px-4 py-3 text-right text-xs font-medium text-emerald-700">
                        −{formatAED(order.discountAmount)}
                      </td>
                      <td className="px-5 py-3 text-right text-xs font-semibold text-ink">
                        {formatAED(order.total)}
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
