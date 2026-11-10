import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PurchaseOrderForm } from "@/components/admin/purchase-order-form";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit purchase order — Admin" };

export default async function EditPurchaseOrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("purchasing");
  const { id } = await params;
  const [order, suppliers] = await Promise.all([
    prisma.purchaseOrder.findUnique({
      where: { id },
      include: { items: { orderBy: { id: "asc" } } },
    }),
    prisma.supplier.findMany({
      select: { id: true, name: true, active: true, paymentTerms: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!order) notFound();
  if (order.status !== "draft") redirect(`/admin/purchase-orders/${order.id}?error=status`);

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link
            href={`/admin/purchase-orders/${order.id}`}
            className="text-xs font-medium text-muted transition hover:text-brand"
          >
            ← {order.reference}
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Edit purchase order</h1>
          <p className="mt-1 text-sm text-muted">
            Only drafts can be edited. Once the order is marked as ordered, cancel and raise a new one if the lines
            change.
          </p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <PurchaseOrderForm
          suppliers={suppliers}
          cancelHref={`/admin/purchase-orders/${order.id}`}
          initial={{
            id: order.id,
            supplierId: order.supplierId,
            supplierName: order.supplierName,
            expectedAt: order.expectedAt ? order.expectedAt.toISOString().slice(0, 10) : "",
            notes: order.notes ?? "",
            items: order.items.map((item) => ({
              productId: item.productId,
              productName: item.productName,
              qtyOrdered: item.qtyOrdered,
              unitCost: item.unitCost,
            })),
          }}
        />
      </div>
    </>
  );
}
