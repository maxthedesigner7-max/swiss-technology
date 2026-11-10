import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SupplierForm } from "@/components/admin/supplier-form";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit supplier — Admin" };

export default async function EditSupplierPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("purchasing");
  const { id } = await params;
  const supplier = await prisma.supplier.findUnique({ where: { id } });
  if (!supplier) notFound();

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <Link
            href={`/admin/suppliers/${supplier.id}`}
            className="text-xs font-medium text-muted transition hover:text-brand"
          >
            ← {supplier.name}
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Edit supplier</h1>
          <p className="mt-1 text-sm text-muted">Update contact details, commercial terms or archive the record.</p>
        </div>
      </div>

      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <SupplierForm
          supplier={{
            id: supplier.id,
            name: supplier.name,
            contactName: supplier.contactName ?? "",
            phone: supplier.phone ?? "",
            email: supplier.email ?? "",
            address: supplier.address ?? "",
            paymentTerms: supplier.paymentTerms ?? "",
            notes: supplier.notes ?? "",
            active: supplier.active,
          }}
          cancelHref={`/admin/suppliers/${supplier.id}`}
        />
      </div>
    </>
  );
}
