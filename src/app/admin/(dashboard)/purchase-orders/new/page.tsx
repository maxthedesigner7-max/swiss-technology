import type { Metadata } from "next";
import Link from "next/link";
import { PurchaseOrderForm } from "@/components/admin/purchase-order-form";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New purchase order — Admin" };

export default async function NewPurchaseOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ supplierId?: string }>;
}) {
  await requirePermission("purchasing");
  const { supplierId } = await searchParams;
  const suppliers = await prisma.supplier.findMany({
    where: { active: true },
    select: { id: true, name: true, active: true, paymentTerms: true },
    orderBy: { name: "asc" },
  });
  const defaultSupplier = supplierId ? suppliers.find((supplier) => supplier.id === supplierId) : undefined;

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/admin/purchase-orders" className="text-xs font-medium text-muted transition hover:text-brand">
            ← All purchase orders
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">New purchase order</h1>
          <p className="mt-1 text-sm text-muted">
            Draft the order now, send it when ready, and receive stock against it when the delivery lands.
          </p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <PurchaseOrderForm
          suppliers={suppliers}
          cancelHref="/admin/purchase-orders"
          initial={
            defaultSupplier
              ? {
                  id: "",
                  supplierId: defaultSupplier.id,
                  supplierName: defaultSupplier.name,
                  expectedAt: "",
                  notes: "",
                  items: [],
                }
              : undefined
          }
        />
      </div>
    </>
  );
}
